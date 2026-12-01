-- Global messages' end date (docs/69 §2, the user's ask, 2026-12-01: "add an expiration date parameter").
--
-- 1. broadcasts.expires_at: when set, the message stops by itself at that time, as Stop does: no one new gets it,
--    every copy already written stays (My messages, its gift). Null = it runs until stopped. It falls after the
--    message was written (a date already past would reach no one).
-- 2. broadcast_claim(): 0143's, plus that end. Same signature, same answers otherwise.
--
-- Run after 0143; safe to run again. supabase/seed.sql doesn't inline it (nor 0143).

begin;

-- ---------------------------------------------------------------- 1. the end date

alter table broadcasts add column if not exists expires_at timestamptz;
alter table broadcasts drop constraint if exists broadcasts_expires_after;
alter table broadcasts add constraint broadcasts_expires_after check (expires_at is null or expires_at > created_at);

-- ---------------------------------------------------------------- 2. the claim

create or replace function broadcast_claim(p_device_id text, p_badges int)
returns int
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  dev text;
  n int;
  card int;
  sent int := 0;
  b broadcasts%rowtype;
begin
  if p_device_id is null or length(p_device_id) = 0 or length(p_device_id) > 64 then
    raise exception 'bad device id' using errcode = '22023';
  end if;
  dev := 'device:' || p_device_id;
  -- Two tabs at once: one at a time per key (the account's, then the device's), always in the same order.
  perform pg_advisory_xact_lock(hashtext('broadcast:' || k))
  from unnest(case when uid is null then array[dev] else array[uid::text, dev] end) k;

  if uid is not null then
    -- A guest who signed in here: their copies become their account's, unless the account has that one already.
    delete from feedback f
    where f.user_id is null and f.device_id = p_device_id and f.broadcast_id is not null
      and exists (select 1 from feedback a where a.user_id = uid and a.broadcast_id = f.broadcast_id);
    update feedback f set user_id = uid
    where f.user_id is null and f.device_id = p_device_id and f.broadcast_id is not null;
    -- Their trainer card's badges, when the server has it (the main save's, every region's).
    if to_regclass('public.player_card_regions') is not null then
      execute 'select sum(cardinality(r.badges))::int from player_card_regions r where r.user_id = $1 and r.realm = ''main'''
        into card using uid;
    end if;
  end if;
  n := coalesce(card, greatest(0, least(coalesce(p_badges, 0), 999)));

  perform set_config('pokedice.system_message', 'on', true);
  for b in
    select * from broadcasts x
    where x.active
      and (x.expires_at is null or now() < x.expires_at)
      and x.min_badges <= n and (x.max_badges is null or n <= x.max_badges)
      and not exists (
        select 1 from feedback f
        where f.broadcast_id = x.id
          and (case when uid is null then f.user_id is null and f.device_id = p_device_id else f.user_id = uid end)
      )
    order by x.id
  loop
    insert into feedback (user_id, device_id, title, message, from_admin, reply, gifts, broadcast_id)
    values (uid, p_device_id, b.title, '', true, b.body, b.gifts, b.id);
    sent := sent + 1;
  end loop;
  perform set_config('pokedice.system_message', '', true);
  return sent;
end
$$;

revoke all on function broadcast_claim(text, int) from public;
grant execute on function broadcast_claim(text, int) to anon, authenticated;

commit;
