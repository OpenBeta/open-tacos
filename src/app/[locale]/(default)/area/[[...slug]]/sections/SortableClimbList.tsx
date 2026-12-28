'use client'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { ClimbList } from '@/app/[locale]/(default)/editArea/[slug]/general/components/climb/ClimbListForm'
import { GradeContexts } from '@/js/grades/Grade'
import { ClimbSortBy } from '@/js/grades/climbSort'
import { AreaMetadataType, ClimbType } from '@/js/types'

/**
 * Read-only climb list with a sort dropdown. Sorting only changes the view, not the saved order.
 */
export const SortableClimbList: React.FC<{ gradeContext: GradeContexts, climbs: ClimbType[], areaMetadata: AreaMetadataType }> = ({ gradeContext, climbs, areaMetadata }) => {
  const t = useTranslations()
  const [sortBy, setSortBy] = useState<ClimbSortBy>('leftToRight')
  return (
    <>
      {climbs.length > 1 &&
        <label className='flex items-center justify-end gap-2 mb-4 text-sm'>
          {t('Area.sortBy')}
          <select
            className='select select-sm select-bordered'
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ClimbSortBy)}
          >
            <option value='leftToRight'>{t('Area.leftToRight')}</option>
            <option value='name'>{t('Common.name')}</option>
            <option value='grade'>{t('Common.grade')}</option>
          </select>
        </label>}
      <ClimbList gradeContext={gradeContext} areaMetadata={areaMetadata} climbs={climbs} editMode={false} sortBy={sortBy} />
    </>
  )
}
