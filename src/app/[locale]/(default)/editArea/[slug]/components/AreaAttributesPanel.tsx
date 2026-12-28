'use client'
import { useTranslations } from 'next-intl'
import { EntityIcon, EType } from '../general/components/AreaItem'
import { SidebarNavProps } from './SidebarNav'

/**
 * Show area attributes in a small panel
 */
export const AreaAttributesPanel: React.FC<Omit<SidebarNavProps, 'slug'>> = ({ canAddAreas, canAddClimbs, areaCount, climbCount, isLeaf, isBoulder }) => {
  const t = useTranslations()
  let type: EType
  if (isLeaf) {
    type = isBoulder ? 'boulder' : 'crag'
  } else {
    type = 'area'
  }
  return (
    <section>
      <p className='pl-4 pb-1 font-semibold text-secondary text-sm uppercase'>{t('Edit.attributes')}</p>

      <div className='bg-base-100 rounded-box border p-4'>
        <div className='flex flex-col gap-3 text-base-300 text-xs w-full '>

          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Edit.entityType')}</span> <span className='text-primary font-semibold'><EntityIcon type={type} size={16} /></span>
          </div>

          <hr />

          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Common.crag')}</span> <span className='text-primary font-semibold'>{booleanToYesNo(isLeaf)}</span>
          </div>
          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Common.boulder')}</span> <span className='text-primary font-semibold'>{booleanToYesNo(isBoulder)}</span>
          </div>

          <hr />

          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Common.childAreas')}</span> <span className='text-primary font-semibold'>{areaCount}</span>
          </div>
          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Common.climbs')}</span> <span className='text-primary font-semibold'>{climbCount}</span>
          </div>

          <hr />

          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Edit.allowAreas')}</span> <span className='text-primary font-semibold'>{booleanToYesNo(canAddAreas)}</span>
          </div>
          <div className='flex items-center gap-2 justify-between'>
            <span className='text-scondary'>{t('Edit.allowClimbs')}</span> <span className='text-primary font-semibold'>{booleanToYesNo(canAddClimbs)}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

const booleanToYesNo = (bool: boolean): string => bool ? 'YES' : 'NO'
