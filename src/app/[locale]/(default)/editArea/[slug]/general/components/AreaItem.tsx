import { useTranslations } from 'next-intl'
import { forwardRef } from 'react'
import { Link } from '@/i18n/navigation'
import { Polygon, ShareNetwork, LineSegment, Cube, Path } from '@phosphor-icons/react/dist/ssr'
import { Icon, IconProps } from '@phosphor-icons/react'

import { AreaType } from '@/js/types'
import { DeleteAreaTrigger, DeleteAreaTriggerButtonSm } from '@/components/edit/Triggers'
import { decodeHtmlEntities, getFriendlySlug } from '@/js/utils'

export type EType = 'area' | 'crag' | 'boulder' | 'climb' | 'topo'

const CragIcon = forwardRef<any, IconProps>((props, ref) => <ShareNetwork ref={ref} {...props} className='rotate-90' />)

// type MyIconProps = Icon & {
//   class
// }
const IconMap: Record<EType, Icon> = {
  area: Polygon,
  crag: CragIcon,
  boulder: Cube,
  climb: LineSegment,
  topo: Path
}

export const EntityIcon: React.FC<{ type: EType, withLabel?: boolean, size?: 16 | 20 | 24 | 28, className?: string }> = ({ type, withLabel = true, size = 24, className = '' }) => {
  const t = useTranslations()
  const labels = { area: t('Common.area'), climb: t('Common.climb'), crag: t('Common.crag'), boulder: t('Common.boulder'), topo: t('Area.topo') }
  const IconComponent = IconMap?.[type]
  if (IconComponent == null) return null
  return (
    <div className='flex gap-1 items-center'>
      <IconComponent size={size} weight='duotone' className={className} />
      {withLabel && <span className='text-xs font-light'>{labels[type].toUpperCase()}</span>}
    </div>
  )
}

export const AreaItem: React.FC<{
  area: AreaType
  parentUuid: string
  index: number
  editMode: boolean
}> = ({ area, index, parentUuid, editMode = false }) => {
  const { uuid, areaName, children, climbs } = area
  const displayAreaName = decodeHtmlEntities(areaName)

  // undefined array can mean we forget to include the field in GQL so let's make it not editable
  const canDelete = (children?.length ?? 1) === 0 && (climbs?.length ?? 1) === 0

  const url = editMode ? `/editArea/${uuid}/general` : `/area/${uuid}/${getFriendlySlug(areaName)}`
  return (
    <div className='break-inside-avoid-column break-inside-avoid pb-8'>
      <Link href={url} className='block hover:outline hover:outline-1 hover:rounded-box'>
        <div className='card card-compact card-bordered w-full bg-base-100 shadow  p-2'>
          <div className='flex items-center gap-4 justify-between'>
            <div className='px-2'>
              <div className='area-entity-box'>{index}</div>
            </div>
            <div className='grow uppercase'>
              {displayAreaName}
              <div className='flex items-center justify-between'>
                <AreaIcon area={area} />
              </div>
            </div>
          </div>
        </div>
      </Link>
      {editMode &&
        <div className='flex justify-end py-1'>
          <Actions uuid={uuid} areaName={displayAreaName} parentUuid={parentUuid} canDelete={canDelete} />
        </div>}
    </div>
  )
}

export const AreaIcon: React.FC<{ area: AreaType }> =
  ({ area: { climbs, metadata: { isBoulder } } }) => {
    if ((climbs?.length ?? 0) > 0) {
      return <EntityIcon type='crag' size={20} />
    }
    if (isBoulder) {
      return <EntityIcon type='boulder' size={20} />
    }
    return <EntityIcon type='area' size={20} />
  }

const Actions: React.FC<{
  uuid: string
  areaName: string
  parentUuid: string
  canDelete?: boolean
}> = ({ uuid, parentUuid, areaName, canDelete = false }) => {
  const t = useTranslations()
  return (
    <div className='flex items-center divide-x'>
      <Link className='px-4' href={`/editArea/${uuid}/general`}>
        <button className='btn btn-link btn-primary btn-sm text-secondary font-semibold'>{t('Common.edit')}</button>
      </Link>
      <Link className='px-4' href={`/area/${uuid}`} target='_new'>
        <button className='btn btn-link btn-primary btn-sm text-secondary font-light'>{t('Common.view')}</button>
      </Link>
      <div className='px-4 relative'>
        <DeleteAreaTrigger
          areaName={areaName}
          areaUuid={uuid}
          parentUuid={parentUuid}
          returnToParentPageAfterDelete={false}
        >
          <DeleteAreaTriggerButtonSm disabled={!canDelete} />
        </DeleteAreaTrigger>
      </div>
    </div>
  )
}
