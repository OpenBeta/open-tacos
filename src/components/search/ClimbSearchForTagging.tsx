import { useTranslations } from 'next-intl'
import { AutocompleteClassNames } from '@algolia/autocomplete-js'
import { TagIcon } from '@heroicons/react/24/outline'

import { Autocomplete2 } from './Autocomplete2'
import { xsearchTypesense } from './sources'
import { CUSTOM_CLASSES, ResultContainer } from '../search/XSearch'
import { OnSelectType } from '../search/sources/TypesenseXSearchSources'

import type { JSX } from 'react'

interface XSearchProps {
  label?: JSX.Element
  openSearch?: boolean
  placeholder?: string
  onSelect: OnSelectType
  className?: string
  onCancel?: () => void
}

const noopNavigation = (): void => {}

/**
 * In tagging mode a result is a selection target, not a link.
 * Prevent Algolia's default Enter/Cmd-click navigation so choosing a result
 * only invokes `onSelect`.
 */
const TAGGING_NAVIGATOR = {
  navigate: noopNavigation,
  navigateNewTab: noopNavigation,
  navigateNewWindow: noopNavigation
}

/**
 * Search box for tagging
 */
export default function ClimbSearchForTagging ({ openSearch = false, onSelect, onCancel, label = <TagIconLabel /> }: XSearchProps): JSX.Element {
  const t = useTranslations('Navigation')
  return (
    <Autocomplete2
      label={label}
      placeholder={t('search')}
      open={openSearch}
      onCancel={onCancel}
      navigator={TAGGING_NAVIGATOR}
      classNames={{ ...CUSTOM_CLASSES, detachedSearchButton: 'aa-hidden-mobile-trigger-btn' }}
      getSources={async ({ query }) => {
        if (query?.trim() === '') return []
        return await xsearchTypesense(query, onSelect, false)
      }}
      resultContainer={ResultContainer}
    />
  )
}

const TagIconLabel = (): JSX.Element => {
  const t = useTranslations()
  return (
    <button className='btn btn-ghost btn-circle' aria-label={t('Gallery.search')}>
      <TagIcon className='w-6 h-6' />
    </button>
  )
}

// For customization see algolia.css
export const AA_CUSTOM_TRIGGER_CLASSES: Partial<AutocompleteClassNames> = {
  detachedSearchButton: 'aa-custom-mobile-trigger-btn',
  detachedSearchButtonIcon: 'aa-custom-mobile-trigger-btn-icon',
  detachedSearchButtonPlaceholder: 'aa-custom-mobile-placeholder'
}
