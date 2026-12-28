import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { PlusCircleIcon } from '@heroicons/react/20/solid'

import { TextOnlyCrumbs } from '../../ui/BreadCrumbs'
import { TypesenseDocumentType, TypesenseAreaType } from '../../../js/types'
import { decodeHtmlEntities } from '@/js/utils'

import type { JSX } from 'react'

interface ItemProps {
  item: TypesenseDocumentType
}

export const ClimbItem = ({ item }: ItemProps): JSX.Element => {
  const { climbName, areaNames } = item
  return (
    <div className='px-2 py-3'>
      <div className='text-xs'>
        <TextOnlyCrumbs pathTokens={areaNames} highlightIndices={[]} />
      </div>

      <div className='pt-1 text-sm flex flex-wrap items-center'>
        <div className='flex-1 my-1'>
          <div className='text-base whitespace-nowrap'>{decodeHtmlEntities(climbName)}</div>
        </div>

        <div className='flex-1 flex justify-end whitespace-nowrap'>
          <div className='rounded-lg p-1 px-3 bg-area-cue text-base-100 text-xs
              flex justify-center items-center mr-2'
          >
            {decodeHtmlEntities(item.areaNames[item.areaNames.length - 1])}
          </div>

          <div className='rounded-full p-1 px-3 bg-slate-700 text-white text-xs
              flex justify-center items-center mr-2'
          >
            {item.grade}
          </div>

          <div className='rounded-full p-1 px-3 bg-violet-700 text-white text-xs
              flex justify-center items-center'
          >
            {item.disciplines.join(', ')}
          </div>
        </div>

      </div>
    </div>
  )
}

interface AreaItemProps {
  item: TypesenseAreaType
}
export const AreaItem = ({ item }: AreaItemProps): JSX.Element => <AreaResult item={item} />

function AreaResult ({ item }: AreaItemProps): JSX.Element {
  const t = useTranslations('Search')
  const { pathTokens, highlightIndices, name } = item
  return (
    <div className='py-4 text-xs flex flex-row justify-between gap-2'>
      {pathTokens.length === 1 &&
        <>
          <div className='badge badge-outline badge-lg'>{decodeHtmlEntities(name)} →</div>
          <div className='rounded-lg p-1 px-3 bg-area-cue bg-opacity-40 text-xs mr-2 self-center h-fit'>{t('country')}</div>
        </>}
      {pathTokens.length > 1 &&
        <>
          <TextOnlyCrumbs pathTokens={pathTokens} highlightIndices={highlightIndices} />
          <div className='rounded-lg p-1 px-3 bg-area-cue text-base-100 text-xs mr-2 self-center h-fit'>{t('area')}</div>
        </>}
    </div>
  )
}

export const FAItem = ({ item }: ItemProps): JSX.Element => <FirstAscentResult item={item} />

function FirstAscentResult ({ item }: ItemProps): JSX.Element {
  const t = useTranslations('Search')
  const { climbName, areaNames, fa } = item
  return (
    <div className='py-4 text-xs'>
      <TextOnlyCrumbs pathTokens={areaNames} highlightIndices={[]} />
      <div>
        {t('route')} <b>{decodeHtmlEntities(climbName)}</b>
      </div>
      <div>
        {t('firstAscent')} <b>{fa}</b>
      </div>
    </div>
  )
}

type Section = 'Climbs' | 'Areas' | 'FA' | 'Address'
interface SectionProps {
  source: { sourceId: string }
}

// Algolia invokes templates as callbacks. Render components to read the portal's locale.
export const DefaultHeader = ({ source }: SectionProps): JSX.Element =>
  <SearchHeading section={source.sourceId as Section} />

function SearchHeading ({ section }: { section: Section }): JSX.Element {
  const t = useTranslations('Search')
  return (
    <div className='flex items-center justify-between border-b border-base-content pt-4'>
      <h2 id={section}>{t(section)}</h2>
      <AddNewButton />
    </div>
  )
}

export const DefaultNoResult = ({ source }: SectionProps): JSX.Element =>
  <NoResults section={source.sourceId as Section} />

function NoResults ({ section }: { section: Section }): JSX.Element {
  const t = useTranslations('Search')
  return <div>{t('noResults', { section: t(section) })}</div>
}

export function AddNewButton (): JSX.Element {
  const t = useTranslations('Search')
  return (
    <Link href='/edit' className='flex items-center text-opacity-60 text-sm align-middle gap-1'>
      <PlusCircleIcon className='w-5 h-5 text-accent' />
      <span className='mt-0.5 hover:underline'>{t('addNew')}</span>
    </Link>
  )
}
