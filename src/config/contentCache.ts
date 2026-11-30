// The content downloaded from Supabase, kept in IndexedDB under its configVersion. While the live content is ahead of
// the build (an admin edit not yet pulled into src/data), each player downloads it once per version instead of on every
// visit. Any failure (private mode, quota, no IndexedDB) just means downloading again.
//
// What is kept is the tables' rows as the database gave them (`select *`), and each build turns them into its content
// itself (rowsToBundle) at every load. A build reads the tables its own way (a column it doesn't know is left out, as
// Distortion World's `mode` was by the build before it, 2026-10-15), so a finished bundle saved by one build can't be
// trusted by the next; raw rows can. Until 2026-11-30 the finished bundle was kept per build instead, so every deploy
// made every player download all the content again (~2.5 MB each): the reloads after the deploy of 2026-11-29 came on
// top of a spent Disk IO budget and the database stopped answering (docs/66 §6).
import type { TableRows } from './mapping'

const DB_NAME = 'pokedice'
const STORE = 'content'
const KEY = 'rows'
/** Where finished bundles were kept, per build, until 2026-11-30: dropped at the next write. */
const OLD_KEY = 'remote'

interface Cached {
  version: number
  rows: TableRows
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

/** The cached rows, only when they are this version's. */
export async function readCachedRows(version: number): Promise<TableRows | null> {
  const db = await openDb()
  if (!db) return null
  const hit = await new Promise<Cached | undefined>((resolve) => {
    try {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY)
      req.onsuccess = () => resolve(req.result as Cached | undefined)
      req.onerror = () => resolve(undefined)
    } catch {
      resolve(undefined)
    }
  })
  db.close()
  return hit && hit.version === version && hit.rows ? hit.rows : null
}

/** Keeps one version: the new one replaces the last. */
export async function writeCachedRows(version: number, rows: TableRows): Promise<void> {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put({ version, rows } satisfies Cached, KEY)
      tx.objectStore(STORE).delete(OLD_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    } catch {
      resolve()
    }
  })
  db.close()
}
