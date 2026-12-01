-- Global messages in several languages (docs/69 §2, the user's ask, 2026-12-01: "make it possible to add different
-- languages to the message, not necessarily all, it defaults to english").
--
-- 1. broadcasts.translations: {"fr": {"title": …, "body": …}, …}, any of the game's nine other languages (src/i18n/
--    langs.ts), each with both its title and its words, held to English's limits. The English stays in title / body:
--    a player whose language isn't there reads it.
-- 2. my_feedback(): 0143's, plus `broadcast_langs`, the message's translations, read from the message itself rather
--    than copied: a player who switches language reads theirs. The game picks it (lib/feedback.ts, localizeMessage).
--
-- Run after 0143; safe to run again. supabase/seed.sql doesn't inline it (nor 0143).

begin;

-- ---------------------------------------------------------------- 1. the translations

create or replace function broadcast_translations_ok(p jsonb)
returns boolean
language sql immutable as $$
  select jsonb_typeof(p) = 'object' and not exists (
    select 1 from jsonb_each(p) t
    where t.key not in ('fr', 'es', 'de', 'it', 'pt', 'pt-BR', 'ja', 'ko', 'zh-Hans')
       or jsonb_typeof(t.value) <> 'object'
       or jsonb_typeof(t.value -> 'title') is distinct from 'string'
       or jsonb_typeof(t.value -> 'body') is distinct from 'string'
       or length(trim(t.value ->> 'title')) not between 1 and 120
       or length(trim(t.value ->> 'body')) not between 1 and 4000
       or exists (select 1 from jsonb_object_keys(t.value) k where k not in ('title', 'body'))
  )
$$;

alter table broadcasts add column if not exists translations jsonb not null default '{}';
alter table broadcasts drop constraint if exists broadcasts_translations_ok;
alter table broadcasts add constraint broadcasts_translations_ok check (broadcast_translations_ok(translations));

-- ---------------------------------------------------------------- 2. the player's messages

-- The columns changed, so the function is made again.
drop function if exists my_feedback(text);
create function my_feedback(p_device_id text)
returns table (
  id bigint,
  created_at timestamptz,
  title text,
  message text,
  reply text,
  replied_at timestamptz,
  reply_seen boolean,
  from_admin boolean,
  gifts jsonb,
  gifts_claimed boolean,
  broadcast boolean,
  broadcast_langs jsonb
)
language sql stable security definer set search_path = public as $$
  select f.id, f.created_at, f.title, f.message, f.reply, f.replied_at, f.reply_seen, f.from_admin,
         case when gifts_open() then f.gifts end, f.gifts_claimed_at is not null, f.broadcast_id is not null,
         nullif(b.translations, '{}'::jsonb)
  from feedback f
  left join broadcasts b on b.id = f.broadcast_id
  where (auth.uid() is not null and f.user_id = auth.uid())
     or (f.user_id is null and f.device_id = p_device_id)
  order by f.created_at desc
  limit 200
$$;

revoke all on function my_feedback(text) from public;
grant execute on function my_feedback(text) to anon, authenticated;

commit;
