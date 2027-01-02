'use client'
import { AutocompleteSource } from '@algolia/autocomplete-js'
import { BaseItem } from '@algolia/autocomplete-core'
import { ClockIcon, XMarkIcon } from '@heroicons/react/24/outline'

import { AUTOCOMPLETE_REFRESH_EVENT } from './Autocomplete2'
import { addRecentSearch, clearRecentSearches, getRecentSearches } from './searchHistory'

import type { JSX } from 'react'

export const RECENT_SEARCHES_SOURCE_ID = 'RecentSearches'

/**
 * Item shape for the recent searches source. Algolia Autocomplete stores
 * collections by spreading each item into a new object, so items must be
 * objects — plain strings would be mangled into char-keyed objects.
 * Mirrors the object-item convention of the Typesense sources.
 */
export interface RecentSearchEntry extends BaseItem {
  query: string
}

/**
 * Algolia source listing the local-only recent searches (OpenBeta/open-tacos#1588).
 * Returned by getSources when the search box is focused with an empty query;
 * the panel only opens while there are items (Algolia default shouldPanelOpen).
 */
export const recentSearchesSource = (): AutocompleteSource<RecentSearchEntry> => ({
  sourceId: RECENT_SEARCHES_SOURCE_ID,
  getItems: () => getRecentSearches().map(query => ({ query })),
  getItemInputValue: ({ item }) => item.query,
  onSelect: ({ item, setQuery, setIsOpen }) => {
    addRecentSearch(item.query) // a repeated query moves back to the front
    setQuery(item.query) // run the search for the selected query
    setIsOpen(true)
  },
  templates: {
    header: RecentSearchesHeader,
    item: RecentSearchItem
  }
})

// Algolia invokes header templates as plain functions (not React components),
// so no hooks here. The heading deliberately has no fixed DOM id: desktop and
// mobile XSearch can both be mounted, and a shared id would duplicate.
const RecentSearchesHeader = (): JSX.Element => {
  const onClear = (): void => {
    clearRecentSearches()
    window.dispatchEvent(new Event(AUTOCOMPLETE_REFRESH_EVENT))
  }

  return (
    <div className='flex items-center justify-between border-b border-base-content pt-4'>
      <h2>Recent searches</h2>
      <button
        type='button'
        className='flex items-center text-opacity-60 text-sm align-middle gap-1'
        onClick={onClear}
        aria-label='Clear history'
      >
        <XMarkIcon className='w-4 h-4' />
        <span className='mt-0.5 hover:underline'>Clear history</span>
      </button>
    </div>
  )
}

const RecentSearchItem = ({ item }: { item: RecentSearchEntry }): JSX.Element => {
  return (
    <div className='px-2 py-3 flex items-center gap-2'>
      <ClockIcon className='w-4 h-4 text-base-300' />
      <span className='text-sm'>{item.query}</span>
    </div>
  )
}
