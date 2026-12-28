import { useTranslations, useLocale } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { useRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import Fuse from 'fuse.js'
import { AutocompleteSource } from '@algolia/autocomplete-js'

import { Autocomplete } from './Autocomplete'

import type { JSX } from 'react'
import { countries } from '@/i18n/countries'
import type { Locale } from '@/i18n/routing'

interface XSearchProps {
  isMobile?: boolean
  placeholder?: string
  className?: string
  onSelect?: ({ official, isoCode }: OnSelectProps) => void
}

export interface OnSelectProps {
  official?: string
  isoCode?: string
}
/**
 * Extended search widget
 * @param XSearchProps
 */
export default function CountryList ({ isMobile = true, placeholder: suppliedPlaceholder, className = '', onSelect }: XSearchProps): JSX.Element {
  const t = useTranslations()
  const placeholder = suppliedPlaceholder ?? t('Filters.country')
  const locale = useLocale()
  const panelRootRef = useRef<Root | null>(null)
  const rootRef = useRef<HTMLElement | null>(null)

  return (
    <Autocomplete
      id={CUSTOM_CLASSES.root}
      isMobile={isMobile}
      placeholder={placeholder}
      forceFocus
      getSources={({ query }) => getSources(t, locale, query, onSelect)}
      classNames={CUSTOM_CLASSES}
      containerClassname={className}
      render={({ elements }, root) => {
        const { countrySuggestions } = elements
        if ((panelRootRef.current == null) || rootRef.current !== root) {
          rootRef.current = root
          panelRootRef.current?.unmount()
          panelRootRef.current = createRoot(root)
        }
        panelRootRef.current.render(<div>{countrySuggestions}</div>)
      }}
    />
  )
}

// For customization see global.css
// Use component's className layout/margin, etc
const CUSTOM_CLASSES = {
  panel: 'tag-search-panel',
  item: 'tag-search-item',
  panelLayout: 'tag-search-panelLayout',
  sourceHeader: 'tag-search-sourceHeader',
  form: 'tag-search-form',
  inputWrapper: 'tag-search-inputWrapper',
  inputWrapperPrefix: 'tag-search-inputWrapperPrefix',
  submitButton: 'tag-search-submit-button',
  root: 'climb-tag-search'
}

const getSources = (t: Translator, locale: Locale, query: string, onSelect: any): Array<AutocompleteSource<any>> => {
  const obj = countries.getNames(locale, { select: 'official' })
  const fuse = new Fuse(Object.values(obj), { threshold: 0.2 })
  return [
    {
      sourceId: 'countrySuggestions',
      getItemInputValue: ({ item }) => {
        return item.item
      },
      getItems () {
        return fuse.search(query)
      },
      onSelect ({ item }) {
        if (onSelect != null) {
          onSelect({
            official: item.item,
            isoCode: countries.getSimpleAlpha3Code(item.item, locale)
          }
          )
        }
      },
      templates: {
        item ({ item }) {
          return <div>{item.item}</div>
        },
        noResults () { return t('Filters.noResults') }
      }
    }
  ]
}
