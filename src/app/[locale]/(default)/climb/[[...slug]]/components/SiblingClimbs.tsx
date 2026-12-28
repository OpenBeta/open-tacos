import { useTranslations } from 'next-intl'
import { ClimbList } from '@/app/[locale]/(default)/editArea/[slug]/general/components/climb/ClimbListForm'
import { AreaType } from '@/js/types'
import { decodeHtmlEntities } from '@/js/utils'

/**
 * Show sibling climbs
 */
export const SiblingClimbs: React.FC<{ parentArea: AreaType, climbId: string }> = ({
  parentArea,
  climbId
}) => {
  const t = useTranslations()
  const areaName = decodeHtmlEntities(parentArea.areaName)
  return (
    <>
      <h4>
        {t('Common.routesIn')}{' '}
        {areaName.includes(', The')
          ? 'The '.concat(areaName.slice(0, -5))
          : areaName}
      </h4>
      <hr className='mt-2 mb-2 border-1 border-base-content' />
      <ClimbList
        gradeContext={parentArea.gradeContext}
        climbs={parentArea.climbs}
        areaMetadata={parentArea.metadata}
        routePageId={climbId}
        editMode={false}
      />
    </>
  )
}
