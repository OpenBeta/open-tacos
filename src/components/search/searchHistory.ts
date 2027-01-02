/**
 * Local-only recent search history, persisted in localStorage.
 * See OpenBeta/open-tacos#1588. Per the account-synced user data decision in
 * OpenBeta/open-tacos#1581 the history stays on this device — no backend sync.
 *
 * All access is wrapped in try/catch so SSR, private browsing mode or disabled
 * storage degrade to an empty history instead of throwing.
 */

export const RECENT_SEARCHES_STORAGE_KEY = 'openbeta.recentSearches'

export const MAX_RECENT_SEARCHES = 10

const getStorage = (): Storage | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null // storage disabled (e.g. private mode)
  }
}

/**
 * Recent queries, most recent first, with surrounding whitespace trimmed.
 * Returns [] when storage is unavailable or holds malformed data.
 */
export const getRecentSearches = (): string[] => {
  const store = getStorage()
  if (store == null) return []
  try {
    const raw = store.getItem(RECENT_SEARCHES_STORAGE_KEY)
    if (raw == null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((q): q is string => typeof q === 'string' && q.trim() !== '')
      .map(q => q.trim())
  } catch {
    return []
  }
}

/**
 * Record a query: trims it, moves an existing entry that matches
 * case-insensitively to the front (dedupe) and caps the list at
 * MAX_RECENT_SEARCHES. Empty queries are ignored.
 */
export const addRecentSearch = (query: string): void => {
  const trimmed = query.trim()
  if (trimmed === '') return
  const store = getStorage()
  if (store == null) return
  try {
    const next = [trimmed, ...getRecentSearches().filter(q => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX_RECENT_SEARCHES)
    store.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // storage full or unavailable — history stays unchanged
  }
}

export const clearRecentSearches = (): void => {
  const store = getStorage()
  if (store == null) return
  try {
    store.removeItem(RECENT_SEARCHES_STORAGE_KEY)
  } catch {
    // storage unavailable — nothing to clear
  }
}
