// The content downloaded from Supabase is kept as the tables' rows, under the content version only: a new build
// (every deploy) reads the copy kept on the device instead of downloading all the content again (docs/66 §6).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BUNDLE } from '@/config/bundle'
import { bundleToRows, type TableRows } from '@/config/mapping'

const store = new Map<string, { version: number; rows: TableRows }>()
vi.mock('@/config/contentCache', () => ({
  readCachedRows: async (version: number) => {
    const hit = store.get('rows')
    return hit && hit.version === version ? hit.rows : null
  },
  writeCachedRows: async (version: number, rows: TableRows) => void store.set('rows', { version, rows }),
}))

const rows = bundleToRows(BUNDLE)
let tableReads = 0
const client = {
  from: (table: string) => ({
    select: () => ({
      eq: () => ({ maybeSingle: async () => ({ data: { value: 7 }, error: null }) }),
      range: async (from: number, to: number) => {
        tableReads++
        const all = (rows as Record<string, unknown[]>)[table] ?? []
        return { data: all.slice(from, to + 1), error: null }
      },
    }),
  }),
}
vi.mock('@/lib/supabase', () => ({ getSupabase: async () => client }))

const { checkContentVersion } = await import('@/config/remote')

beforeEach(() => {
  store.clear()
  tableReads = 0
})

describe('the content kept on the device', () => {
  it('is downloaded once per content version, then read from the device whatever the build', async () => {
    const first = await checkContentVersion(6)
    expect(first?.bundle).toBeTruthy()
    const reads = tableReads
    expect(reads).toBeGreaterThan(0)
    expect(store.get('rows')?.version).toBe(7)
    // The next load, after a deploy: the same content version, no table read again.
    const again = await checkContentVersion(6)
    expect(tableReads).toBe(reads)
    expect(again?.bundle).toEqual(first?.bundle)
  })

  it('a copy of another content version is downloaded again; the latest in memory reads nothing', async () => {
    store.set('rows', { version: 6, rows })
    await checkContentVersion(5)
    expect(tableReads).toBeGreaterThan(0)
    tableReads = 0
    expect(await checkContentVersion(7)).toEqual({ bundle: null })
    expect(tableReads).toBe(0)
  })
})
