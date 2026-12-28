'use client'
import { AutocompleteClassNames } from '@algolia/autocomplete-js'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useRouter } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { Autocomplete2 } from './Autocomplete2'
import { xsearchTypesense } from './sources'
import { entityToUrl, OnSelectType } from './sources/TypesenseXSearchSources'
import { AddNewButton } from './templates/ClimbResultXSearch'
import { ReactNode, type JSX } from 'react'
interface XSearchProps {
  placeholder?: string
}
/**
 * Extended search widget
 * @param XSearchProps
 */
export default function XSearch ({ placeholder }: XSearchProps): JSX.Element {
  const t = useTranslations('Navigation')
  const openEntity = useOpenEntity()
  return (
    <Autocomplete2
      id={CUSTOM_CLASSES.root}
      placeholder={placeholder ?? t('searchHint')}
      getSources={async ({ query }) => {
        'use client'
        return await xsearchTypesense(query, openEntity)
      }}
      classNames={CUSTOM_CLASSES}
      resultContainer={ResultContainer}
    />
  )
}

export function XSearchMinimal ({ placeholder }: XSearchProps): JSX.Element {
  const t = useTranslations('Navigation')
  const openEntity = useOpenEntity()
  return (
    <Autocomplete2
      id={CUSTOM_CLASSES.root}
      placeholder={placeholder ?? t('searchHint')}
      open={false}
      label={
        <button className='btn btn-outline btn-md rounded-full no-animation border-2 shadow-md' aria-label={t('search')}>
          <MagnifyingGlassIcon className='w-5 h-5 stroke-2' /> <span className='hidden md:block text-xs md:pr-1.5'>{t('search')}</span>
        </button>
      }
      getSources={async ({ query }) => {
        return await xsearchTypesense(query, openEntity)
      }}
      classNames={{ ...CUSTOM_CLASSES, detachedSearchButton: 'aa-hidden-mobile-trigger-btn' }}
      resultContainer={ResultContainer}
    />
  )
}

/**
 * Navigate to the selected search result with client-side routing
 */
const useOpenEntity = (): OnSelectType => {
  const router = useRouter()
  return (item) => {
    const url = entityToUrl(item)
    if (url != null) router.push(url)
  }
}

export const CUSTOM_CLASSES: Partial<AutocompleteClassNames> = {
  detachedFormContainer: 'xsearch-detachedFormContainer',
  panel: 'xsearch-panel',
  item: 'xsearch-item',
  panelLayout: 'xsearch-panelLayout',
  sourceHeader: 'xsearch-sourceHeader',
  form: 'xsearch-form',
  root: 'xsearch',
  inputWrapperPrefix: 'xsearch-inputWrapperPrefix',
  inputWrapper: 'xsearch-inputWrapper',
  detachedSearchButton: 'xsearch-trigger-btn',
  detachedSearchButtonIcon: 'xsearch-trigger-btn-icon',
  detachedSearchButtonPlaceholder: 'xsearch-detachedSearchButtonPlaceholder',
  submitButton: 'xsearch-submitButton'
}

export const XSearchMobile = (): JSX.Element => {
  const t = useTranslations('Navigation')
  const openEntity = useOpenEntity()
  return (
    <Autocomplete2
      label={
        <button aria-label={t('search')} className='btn btn-ghost btn-square'>
          <MagnifyingGlassIcon className='stroke-white w-6 h-6 stroke-2' />
        </button>
      }
      placeholder={t('search')}
      classNames={{ detachedSearchButton: 'aa-hidden-mobile-trigger-btn' }}
      getSources={async ({ query }) => {
        'use client'
        if (query?.trim() === '') return []
        return await xsearchTypesense(query, openEntity)
      }}
      resultContainer={ResultContainer}
    />
  )
}

export const ResultContainer = (children: ReactNode[]): ReactNode => <SearchPanel sections={children} />

function SearchPanel ({ sections }: { sections: ReactNode[] }): JSX.Element {
  const t = useTranslations('Search')
  const faSection = document.getElementById('FA')
  const addressSection = document.getElementById('Address')

  return (
    <div className='aa-PanelLayout aa-Panel--scrollable'>
      <section className='my-4 flex flex-wrap gap-x-4'>
        <button
          onClick={() => {
            document.getElementById('Climbs')?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          {t('Climbs')}
        </button>
        <button
          onClick={() => {
            document.getElementById('Areas')?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          {t('Areas')}
        </button>
        {(faSection != null) &&
          <button
            onClick={() => {
              faSection?.scrollIntoView({ behavior: 'smooth' })
            }}
          >{t('FA')}
          </button>}
        {(addressSection != null) &&
          <button
            onClick={() => {
              addressSection?.scrollIntoView({ behavior: 'smooth' })
            }}
          >{t('Address')}
          </button>}
      </section>
      {(sections?.length ?? 0) === 0
        ? (
          <section className='alert flex-col'>
            <div className='text-base-300 text-sm'>{t('notFound')}</div>
            <AddNewButton />
          </section>
          )
        : (<>{sections}</>)}
    </div>
  )
}
