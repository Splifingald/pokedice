// Admin › Messages › Global messages (docs/69): one message for every player, or only those holding so many badges
// (every region's together), with a title, words (addresses become links, a YouTube address alone on its line the
// video) and gifts if you like. The server writes each player's copy when their game asks (migration 0143,
// broadcast_claim), and it pops up on Home. No switch: a message goes to every player it reaches as soon as it's sent
// (the user's call, 2026-11-08). It can be stopped (no one new gets it) or deleted (every copy goes), and given an end
// date (migration 0163): then it stops by itself. Its title and words can come in other languages too (migration
// 0164), any of them: a player whose language isn't there reads the English.
import { useCallback, useEffect, useState } from 'react'
import { PixelIcon } from '@/components/icons'
import { PixelButton } from '@/components/PixelButton'
import { ReplyBox } from '@/components/ContactModal'
import {
  BROADCAST_BADGES_MAX,
  BROADCAST_BODY_MAX,
  BROADCAST_TITLE_MAX,
  BROADCAST_LANGS,
  broadcastAudienceOk,
  broadcastEnded,
  broadcastTextIn,
  broadcastTranslationsOk,
  parseGifts,
  type BroadcastTranslations,
  type Gift,
} from '@/engine'
import { LANG_LABELS, type Lang } from '@/i18n'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { pushToast, useGame } from '@/store/game'
import { cx } from '@/theme/util'
import { GiftEditor, GiftList } from './GiftEditor'
import { inputCls, NumInput } from './widgets'

async function client() {
  const c = await getSupabase()
  if (!c) throw new Error('Supabase is not configured')
  return c
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

/** An ISO time as a datetime-local value, read as UTC ("2026-12-10T18:00"), and back: as Admin › Events. */
const toInput = (iso: string | null) =>
  iso && Number.isFinite(Date.parse(iso)) ? new Date(iso).toISOString().slice(0, 16) : ''
const fromInput = (v: string) => {
  const ms = Date.parse(`${v}:00Z`)
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null
}

/** The end date's field: UTC, empty for none, your own time under it. */
function EndInput({ value, onChange }: { value: string | null; onChange: (iso: string | null) => void }) {
  const past = value != null && broadcastEnded(value, Date.now())
  return (
    <label className="flex flex-col gap-1 text-base">
      Ends (UTC) — empty: runs until you stop it
      <span className="flex gap-2">
        <input
          type="datetime-local"
          className={cx(inputCls, 'max-w-[16rem]')}
          value={toInput(value)}
          onChange={(e) => onChange(e.target.value ? fromInput(e.target.value) : null)}
        />
        {value && (
          <PixelButton size="sm" onClick={() => onChange(null)}>
            No end
          </PixelButton>
        )}
      </span>
      <span className={cx('text-base', past ? 'text-danger' : 'text-muted')}>
        {value
          ? past
            ? 'That time has passed: it would reach no one.'
            : `${when(value)} your time. From then no one new gets it; the copies sent stay.`
          : 'No end date.'}
      </span>
    </label>
  )
}

type OtherLang = (typeof BROADCAST_LANGS)[number]

/** The message's other languages: each one added has its own title and words; English stays the default. */
function LangEditor({
  value,
  onChange,
}: {
  value: BroadcastTranslations
  onChange: (t: BroadcastTranslations) => void
}) {
  const added = BROADCAST_LANGS.filter((l) => value[l])
  const left = BROADCAST_LANGS.filter((l) => !value[l])
  const set = (lang: OtherLang, patch: Partial<{ title: string; body: string }>) =>
    onChange({ ...value, [lang]: { title: '', body: '', ...value[lang], ...patch } })
  const drop = (lang: OtherLang) => {
    const next = { ...value }
    delete next[lang]
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-2">
      {added.map((lang) => {
        const t = value[lang]!
        return (
          <fieldset key={lang} lang={lang} className="flex flex-col gap-2 border-l-[4px] border-l-edge pl-3">
            <div className="flex items-center gap-2">
              <legend className="text-xl leading-none">{LANG_LABELS[lang]}</legend>
              <span className="flex-1" />
              <PixelButton size="sm" variant="danger" onClick={() => drop(lang)}>
                Remove
              </PixelButton>
            </div>
            <label className="flex flex-col gap-1 text-lg">
              Title
              <input
                value={t.title}
                onChange={(e) => set(lang, { title: e.target.value })}
                maxLength={BROADCAST_TITLE_MAX}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-lg">
              Message
              <textarea
                value={t.body}
                onChange={(e) => set(lang, { body: e.target.value })}
                maxLength={BROADCAST_BODY_MAX}
                rows={5}
                className="copy w-full resize-y border-[3px] border-edge bg-panel p-2 text-lg leading-snug"
              />
            </label>
            {(!t.title.trim() || !t.body.trim()) && (
              <span className="text-base text-danger">Both the title and the message, or remove it.</span>
            )}
          </fieldset>
        )
      })}
      {left.length > 0 && (
        <label className="flex flex-wrap items-center gap-2 text-base">
          {added.length ? 'Another language' : 'Other languages (English is the default)'}
          <select
            value=""
            className={cx(inputCls, 'w-auto')}
            onChange={(e) => {
              const lang = e.target.value as OtherLang
              if (lang) set(lang, {})
            }}
          >
            <option value="">Add a language…</option>
            {left.map((l) => (
              <option key={l} value={l}>
                {LANG_LABELS[l]}
              </option>
            ))}
          </select>
        </label>
      )}
      <span className="text-base text-muted">
        A player reads their game’s language when you wrote it, else the English. Links and videos work the
        same in each.
      </span>
    </div>
  )
}

/** The translations as sent: each one's title and words trimmed. */
const trimmed = (t: BroadcastTranslations): BroadcastTranslations =>
  Object.fromEntries(
    Object.entries(t).map(([l, v]) => [l, { title: v.title.trim(), body: v.body.trim() }]),
  ) as BroadcastTranslations

/** A message as the table holds it. */
export interface BroadcastRow {
  id: number
  created_at: string
  title: string
  body: string
  min_badges: number
  max_badges: number | null
  gifts: Gift[] | null
  active: boolean
  /** When it stops by itself (0163); null = runs until stopped. */
  expires_at?: string | null
  /** Its other languages (0164); English is title / body. */
  translations?: BroadcastTranslations | null
}

interface Stats {
  sent: number
  seen: number
  opened: number
}

/** "Every player" / "5 badges or more" / "0 to 2 badges" / "exactly 8 badges". */
export function audienceLabel(min: number, max: number | null): string {
  const b = (n: number) => `${n} badge${n === 1 ? '' : 's'}`
  if (max == null) return min === 0 ? 'Every player' : `${b(min)} or more`
  if (min === max) return `Exactly ${b(min)}`
  return `${min} to ${b(max)}`
}

/** The form: title, words, badges, gifts, and how the player will see it. */
function Composer({ onSent }: { onSent: (row: BroadcastRow) => void }) {
  const data = useGame((s) => s.data)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [min, setMin] = useState<number>(0)
  const [max, setMax] = useState<number | null>(null)
  const [gifts, setGifts] = useState<Gift[]>([])
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [langs, setLangs] = useState<BroadcastTranslations>({})
  const [previewLang, setPreviewLang] = useState<Lang>('en')
  const [giving, setGiving] = useState(false)
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const audience = { minBadges: min, maxBadges: max }
  const rangeOk = broadcastAudienceOk(audience)
  const endOk = expiresAt == null || !broadcastEnded(expiresAt, Date.now())
  const translations = trimmed(langs)
  const langsOk = broadcastTranslationsOk(translations)
  const langCount = Object.keys(translations).length
  const ready = !!title.trim() && !!body.trim() && rangeOk && endOk && langsOk && !busy
  const shownLang = previewLang === 'en' || langs[previewLang as OtherLang] ? previewLang : 'en'
  const preview_ = broadcastTextIn({ title: title.trim(), body: body.trim() }, translations, shownLang)

  const send = async () => {
    if (!ready) return
    const who = audienceLabel(min, max).toLowerCase()
    const gift = gifts.length ? ` with ${gifts.length === 1 ? 'a gift' : `${gifts.length} gifts`}` : ''
    const until = expiresAt ? `, until ${when(expiresAt)} your time` : ''
    const also = langCount ? ` (English + ${langCount} other language${langCount === 1 ? '' : 's'})` : ''
    if (
      !window.confirm(
        `Send "${title.trim()}"${also}${gift} to ${who === 'every player' ? 'every player' : `players with ${who}`}${until}?`,
      )
    )
      return
    setBusy(true)
    try {
      const { data: row, error } = await (
        await client()
      )
        .from('broadcasts')
        .insert({
          title: title.trim(),
          body: body.trim(),
          min_badges: min,
          max_badges: max,
          gifts: gifts.length ? gifts : null,
          // Left out when empty, so a database without 0163 still takes a message with no end.
          ...(expiresAt ? { expires_at: expiresAt } : {}),
          // The same for 0164: only sent when there is one.
          ...(langCount ? { translations } : {}),
        })
        .select('*')
        .single()
      if (error) throw error
      onSent(row as BroadcastRow)
      setTitle('')
      setBody('')
      setMin(0)
      setMax(null)
      setGifts([])
      setExpiresAt(null)
      setLangs({})
      setPreviewLang('en')
      setGiving(false)
      setPreview(false)
      pushToast('Global message sent: players get it as their game next asks', 'good')
    } catch (e) {
      pushToast(e instanceof Error ? e.message : String(e), 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-lg">
        Title — the pop-up’s (English)
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={BROADCAST_TITLE_MAX}
          className={inputCls}
        />
      </label>
      <label className="flex flex-col gap-1 text-lg">
        Message
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={BROADCAST_BODY_MAX}
          rows={6}
          className="copy w-full resize-y border-[3px] border-edge bg-panel p-2 text-lg leading-snug"
        />
        <span className="text-base text-muted">
          English, the default. Addresses (https://… or www.…) become links. A YouTube address on a line of
          its own becomes the video, played in the message.
        </span>
      </label>
      <LangEditor value={langs} onChange={setLangs} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex w-36 flex-col text-base">
          At least (badges)
          <NumInput
            value={min}
            min={0}
            max={BROADCAST_BADGES_MAX}
            onChange={(v) => setMin(Math.max(0, Math.min(BROADCAST_BADGES_MAX, Math.round(v ?? 0))))}
          />
        </label>
        <label className="flex w-36 flex-col text-base">
          At most (empty: no top)
          <NumInput
            value={max}
            min={0}
            max={BROADCAST_BADGES_MAX}
            nullable
            onChange={(v) =>
              setMax(v == null ? null : Math.max(0, Math.min(BROADCAST_BADGES_MAX, Math.round(v))))
            }
          />
        </label>
        <span
          className={cx('flex min-h-[34px] items-center text-base', rangeOk ? 'text-muted' : 'text-danger')}
        >
          {rangeOk
            ? `${audienceLabel(min, max)} — every region’s badges together. A player who reaches the range later gets it then, while it runs.`
            : '“At most” can’t be under “at least”.'}
        </span>
      </div>
      <EndInput value={expiresAt} onChange={setExpiresAt} />
      {giving ? (
        <GiftEditor
          data={data}
          gifts={gifts}
          onChange={setGifts}
          hint="each player opens them when they close the message"
        />
      ) : (
        <PixelButton size="sm" className="self-start" onClick={() => setGiving(true)}>
          <PixelIcon name="gift" size={18} /> Add a gift for everyone
        </PixelButton>
      )}
      {preview && body.trim() && (
        <div className="flex flex-col gap-1 bg-paper p-3 shadow-card">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base text-muted">How it reads in the game (the pop-up and My messages)</p>
            {langCount > 0 && (
              <select
                value={shownLang}
                className={cx(inputCls, 'w-auto')}
                onChange={(e) => setPreviewLang(e.target.value as Lang)}
              >
                {(['en', ...BROADCAST_LANGS.filter((l) => langs[l])] as Lang[]).map((l) => (
                  <option key={l} value={l}>
                    {LANG_LABELS[l]}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div lang={shownLang} className="flex flex-col gap-1">
            <p className="break-words text-2xl leading-tight">{preview_.title || '(no title)'}</p>
            <ReplyBox reply={preview_.body} at={new Date().toISOString()} fromDev />
          </div>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <PixelButton size="sm" disabled={!body.trim()} onClick={() => setPreview((p) => !p)}>
          {preview ? 'Hide preview' : 'Preview'}
        </PixelButton>
        <PixelButton size="sm" variant="primary" disabled={!ready} onClick={() => void send()}>
          {busy ? 'Sending…' : 'Send to players'}
        </PixelButton>
      </div>
    </div>
  )
}

/** One message sent: what it says, who it reaches, its numbers, Stop / Resume and Delete. */
function BroadcastCard({
  b,
  stats,
  onChange,
  onDelete,
}: {
  b: BroadcastRow
  stats: Stats | undefined
  onChange: (b: BroadcastRow) => void
  onDelete: () => void
}) {
  const data = useGame((s) => s.data)
  const [busy, setBusy] = useState(false)
  const [editingEnd, setEditingEnd] = useState(false)
  const [end, setEnd] = useState<string | null>(b.expires_at ?? null)
  const gifts = parseGifts(b.gifts)
  const ended = broadcastEnded(b.expires_at ?? null, Date.now())
  const state = !b.active ? 'STOPPED' : ended ? 'ENDED' : 'RUNNING'
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      pushToast(e instanceof Error ? e.message : String(e), 'bad')
    } finally {
      setBusy(false)
    }
  }
  const toggle = () =>
    run(async () => {
      const { error } = await (await client()).from('broadcasts').update({ active: !b.active }).eq('id', b.id)
      if (error) throw error
      onChange({ ...b, active: !b.active })
    })
  const saveEnd = () =>
    run(async () => {
      if (end != null && broadcastEnded(end, Date.now())) throw new Error('That time has passed.')
      const { error } = await (await client()).from('broadcasts').update({ expires_at: end }).eq('id', b.id)
      if (error) throw error
      onChange({ ...b, expires_at: end })
      setEditingEnd(false)
    })
  const remove = () =>
    run(async () => {
      const copies = stats?.sent
        ? ` Its ${stats.sent} copies go from players’ messages too, opened gifts or not.`
        : ''
      if (!window.confirm(`Delete "${b.title}"? This can't be undone.${copies}`)) return
      const { error } = await (await client()).from('broadcasts').delete().eq('id', b.id)
      if (error) throw error
      onDelete()
    })
  return (
    <li
      className={cx(
        'pixel-panel flex flex-col gap-2 p-3',
        state === 'RUNNING' && 'border-l-[6px] border-l-gold',
      )}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="min-w-0 break-words text-2xl leading-none">
          <span
            className={cx(
              'mr-2 px-1 text-base text-ink shadow-ring-line',
              state === 'RUNNING' ? 'bg-gold' : 'bg-well',
            )}
          >
            {state}
          </span>
          {b.title}
        </h3>
        <span className="ml-auto text-base text-muted">{when(b.created_at)}</span>
      </div>
      <p className="text-lg text-muted">
        {audienceLabel(b.min_badges, b.max_badges)}
        {' · '}
        {stats
          ? `${stats.sent} sent · ${stats.seen} seen${gifts.length ? ` · ${stats.opened} gifts opened` : ''}`
          : 'none sent yet'}
        {' · '}
        {b.expires_at ? `${ended ? 'ended' : 'ends'} ${when(b.expires_at)}` : 'no end date'}
        {' · '}
        {['English', ...BROADCAST_LANGS.filter((l) => b.translations?.[l]).map((l) => LANG_LABELS[l])].join(
          ', ',
        )}
      </p>
      <ReplyBox reply={b.body} at={null} fromDev />
      {gifts.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1.5 text-lg leading-none">
            <PixelIcon name="gift" size={18} />
            {gifts.length === 1 ? 'A gift for each' : `${gifts.length} gifts for each`}
          </p>
          <GiftList data={data} gifts={gifts} />
        </div>
      )}
      {editingEnd && (
        <div className="flex flex-col gap-2 bg-paper p-2 shadow-card">
          <EndInput value={end} onChange={setEnd} />
          <div className="flex justify-end gap-2">
            <PixelButton
              size="sm"
              onClick={() => {
                setEnd(b.expires_at ?? null)
                setEditingEnd(false)
              }}
            >
              Cancel
            </PixelButton>
            <PixelButton size="sm" variant="primary" disabled={busy} onClick={() => void saveEnd()}>
              Save the end date
            </PixelButton>
          </div>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {!editingEnd && (
          <PixelButton size="sm" disabled={busy} onClick={() => setEditingEnd(true)}>
            {b.expires_at ? 'Change the end date' : 'Set an end date'}
          </PixelButton>
        )}
        <PixelButton size="sm" disabled={busy} onClick={() => void toggle()}>
          {b.active ? 'Stop (no one new gets it)' : 'Resume'}
        </PixelButton>
        <PixelButton size="sm" variant="danger" disabled={busy} onClick={() => void remove()}>
          Delete
        </PixelButton>
      </div>
    </li>
  )
}

/** The section: the form, and every message sent, newest first. */
export function BroadcastsPanel() {
  const [rows, setRows] = useState<BroadcastRow[] | null>(null)
  const [stats, setStats] = useState<Record<number, Stats>>({})
  const [error, setError] = useState<string | null>(null)
  const [writing, setWriting] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    try {
      const c = await client()
      const { data, error } = await c.from('broadcasts').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setRows((data ?? []) as BroadcastRow[])
      const { data: s, error: e2 } = await c.rpc('broadcast_stats')
      if (e2) throw e2
      setStats(
        Object.fromEntries(
          ((s ?? []) as { id: number; sent: number; seen: number; opened: number }[]).map((r) => [
            Number(r.id),
            { sent: Number(r.sent), seen: Number(r.seen), opened: Number(r.opened) },
          ]),
        ),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => {
    if (isSupabaseConfigured) void load()
  }, [load])

  return (
    <div className="pixel-panel flex flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex items-center gap-2 text-2xl leading-none">
          <PixelIcon name="mail" size={22} />
          Global messages
        </h3>
        <span className="flex-1" />
        <PixelButton size="sm" onClick={() => void load()}>
          Refresh
        </PixelButton>
        <PixelButton
          size="sm"
          variant={writing ? undefined : 'primary'}
          onClick={() => setWriting((w) => !w)}
        >
          {writing ? 'Close the form' : 'Write one'}
        </PixelButton>
      </div>
      <p className="text-base leading-snug text-muted">
        One message for every player, or for those with so many badges (every region’s together). Each player
        who qualifies gets their copy the next time their game asks (on load, on the way to Home, at most
        every 10 minutes), and it pops up on Home. No switch: a message goes out as soon as you send it. With
        an end date it stops by itself then (no one new gets it). Gifts need the Gifts switch above.
      </p>
      {writing && (
        <Composer
          onSent={(row) => {
            setRows((cur) => [row, ...(cur ?? [])])
            setWriting(false)
          }}
        />
      )}
      {error ? (
        <p className="text-danger">
          Could not load the global messages: {error}. Has supabase/migrations/0143_broadcasts.sql been run?
        </p>
      ) : !rows ? (
        <p className="text-lg">Loading…</p>
      ) : !rows.length ? (
        <p className="text-lg text-muted">No global message yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((b) => (
            <BroadcastCard
              key={b.id}
              b={b}
              stats={stats[b.id]}
              onChange={(next) => setRows((cur) => cur?.map((r) => (r.id === next.id ? next : r)) ?? cur)}
              onDelete={() => setRows((cur) => cur?.filter((r) => r.id !== b.id) ?? cur)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
