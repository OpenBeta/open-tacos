import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  MAX_RECENT_SEARCHES,
  RECENT_SEARCHES_STORAGE_KEY
} from '../searchHistory'

describe('searchHistory', () => {
  beforeEach(() => {
    window.localStorage.clear()
    jest.restoreAllMocks()
  })

  it('returns an empty list when nothing is stored', () => {
    expect(getRecentSearches()).toEqual([])
  })

  it('adds queries most-recent-first', () => {
    addRecentSearch('red rock')
    addRecentSearch('cat in the hat')
    expect(getRecentSearches()).toEqual(['cat in the hat', 'red rock'])
  })

  it('trims queries and ignores empty ones', () => {
    addRecentSearch('  red rock  ')
    addRecentSearch('   ')
    expect(getRecentSearches()).toEqual(['red rock'])
  })

  it('dedupes by moving a repeated query to the front', () => {
    addRecentSearch('red rock')
    addRecentSearch('cat in the hat')
    addRecentSearch('red rock')
    expect(getRecentSearches()).toEqual(['red rock', 'cat in the hat'])
  })

  it('dedupes case-insensitively', () => {
    addRecentSearch('red rock')
    addRecentSearch('RED ROCK')
    expect(getRecentSearches()).toEqual(['RED ROCK'])
  })

  it('trims stored entries with surrounding whitespace when reading', () => {
    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(['  red rock  ', 'cat in the hat']))
    expect(getRecentSearches()).toEqual(['red rock', 'cat in the hat'])
  })

  it('caps the history at MAX_RECENT_SEARCHES', () => {
    for (let i = 0; i < MAX_RECENT_SEARCHES + 5; i++) {
      addRecentSearch(`query ${i}`)
    }
    const history = getRecentSearches()
    expect(history).toHaveLength(MAX_RECENT_SEARCHES)
    expect(history[0]).toBe(`query ${MAX_RECENT_SEARCHES + 4}`)
    expect(history).not.toContain('query 0')
  })

  it('clears the history', () => {
    addRecentSearch('red rock')
    clearRecentSearches()
    expect(getRecentSearches()).toEqual([])
    expect(window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)).toBeNull()
  })

  it('returns an empty list when stored data is malformed', () => {
    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, '{not json')
    expect(getRecentSearches()).toEqual([])

    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify({ nope: true }))
    expect(getRecentSearches()).toEqual([])

    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(['ok', 42, '']))
    expect(getRecentSearches()).toEqual(['ok'])
  })

  it('degrades to an empty list when storage read throws (private mode)', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(getRecentSearches()).toEqual([])
  })

  it('does not throw when storage write throws', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => addRecentSearch('red rock')).not.toThrow()
  })

  it('does not throw when storage remove throws', () => {
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => clearRecentSearches()).not.toThrow()
  })

  it('is safe when window is undefined (SSR)', () => {
    const original = Object.getOwnPropertyDescriptor(global, 'window')
    Object.defineProperty(global, 'window', { value: undefined, configurable: true, writable: true })
    try {
      expect(getRecentSearches()).toEqual([])
      expect(() => addRecentSearch('red rock')).not.toThrow()
      expect(() => clearRecentSearches()).not.toThrow()
    } finally {
      if (original != null) Object.defineProperty(global, 'window', original)
    }
  })
})
