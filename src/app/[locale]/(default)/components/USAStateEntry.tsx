'use client'
import { useTranslations, useLocale } from 'next-intl'

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { decodeHtmlEntities, getAreaPageFriendlyUrl } from '@/js/utils'
import { DEFAULT_MAX_AREAS_PER_STATE } from '@/js/graphql/usaTableOfContent'

export interface ToCAreaSummary {
  uuid: string
  areaName: string
}

export interface USAStateEntryProps {
  name: string
  uuid: string
  totalClimbs: number
  areas: ToCAreaSummary[]
  maxAreasPerState?: number
}

/**
 * State column entry for USA table of contents with expand/collapse toggle
 */
export const USAStateEntry: React.FC<USAStateEntryProps> = ({
  name,
  uuid,
  totalClimbs,
  areas,
  maxAreasPerState = DEFAULT_MAX_AREAS_PER_STATE
}) => {
  const t = useTranslations()
  const locale = useLocale()
  const [expanded, setExpanded] = useState(false)
  const hasHiddenAreas = maxAreasPerState > 0 && areas.length > maxAreasPerState
  const visibleAreas = hasHiddenAreas && !expanded
    ? areas.slice(0, maxAreasPerState)
    : areas
  const hiddenCount = areas.length - maxAreasPerState

  return (
    <div className='mb-10 break-inside-avoid-column break-inside-avoid'>
      <Link prefetch={false} href={getAreaPageFriendlyUrl(uuid, name)} className='flex items-end justify-between'>
        <span className=' font-semibold'>{decodeHtmlEntities(name)}</span>
        <span className='text-xs text-base-content/80'>
          {new Intl.NumberFormat(locale).format(totalClimbs)}
        </span>
      </Link>
      <hr className='mb-2 border-1 border-base-content/60' />
      <div className='flex flex-col'>
        {visibleAreas.map((area) => <ToCAreaEntry key={area.uuid} {...area} />)}
        {hasHiddenAreas && (
          <button
            type='button'
            onClick={() => setExpanded(prev => !prev)}
            aria-expanded={expanded}
            className='mt-1 w-fit text-left text-xs font-medium text-primary hover:underline cursor-pointer'
          >
            {expanded ? t('Common.showFewer') : t('Home.showAll', { count: hiddenCount })}
          </button>
        )}
      </div>
    </div>
  )
}

export const ToCAreaEntry: React.FC<ToCAreaSummary> =
  ({ uuid, areaName }) => (<Link key={uuid} className='text-xs hover:underline' href={getAreaPageFriendlyUrl(uuid, areaName)} prefetch={false}>{decodeHtmlEntities(areaName)}</Link>)
