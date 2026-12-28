import { useTranslations } from 'next-intl'
import clx from 'classnames'
import { Link } from '@/i18n/navigation'
import { AreaMetadataType, ClimbDisciplineRecord, ClimbType } from '@/js/types'
import { disciplineTypeToDisplay } from '@/js/grades/util'
import { decodeHtmlEntities, removeTypenameFromDisciplines, climbLeftRightIndexComparator, getClimbPageFriendlyUrl } from '@/js/utils'
import Grade, { GradeContexts } from '@/js/grades/Grade'
import { ClimbSortBy, sortClimbs } from '@/js/grades/climbSort'
import { ClimbListMiniToolbar } from '../../../manageClimbs/components/ClimbListMiniToolbar'

export const ClimbList: React.FC<{ gradeContext: GradeContexts, climbs: ClimbType[], areaMetadata: AreaMetadataType, editMode: boolean, routePageId?: string, sortBy?: ClimbSortBy }> = ({ gradeContext, climbs, areaMetadata, editMode, routePageId, sortBy = 'leftToRight' }) => {
  const leftToRightClimbs = [...climbs].sort(climbLeftRightIndexComparator)
  const sortedClimbs = sortClimbs(climbs, sortBy, gradeContext, areaMetadata.isBoulder)
  return (
    <div>
      {climbs.length === 0
        ? (
            editMode
              ? <NoClimbsEditModeCTA />
              : <NoClimbsCTA areaId={areaMetadata.areaId} />
          )
        : null}
      <ol className={routePageId === undefined ? clx(climbs.length < 5 ? 'block max-w-sm' : 'three-column-table', 'divide-y divide-base-200') : ''}>
        {sortedClimbs.map((climb) => {
          const isThisRoute = climb.id === routePageId
          return (
            <ClimbRow
              key={climb.id}
              gradeContext={gradeContext}
              areaMetadata={areaMetadata}
              {...climb}
              index={leftToRightClimbs.indexOf(climb) + 1} // always the left-to-right position
              editMode={editMode}
              isThisRoute={isThisRoute}
            />
          )
        })}
      </ol>
    </div>
  )
}

export const ClimbRow: React.FC<ClimbType & { index: number, gradeContext: GradeContexts, areaMetadata: AreaMetadataType, editMode?: boolean, isThisRoute: boolean }> = ({ id, name, type: disciplines, index, gradeContext, grades, areaMetadata, editMode = false, isThisRoute }) => {
  const sanitizedDisciplines = removeTypenameFromDisciplines(disciplines)
  const gradeStr = new Grade(
    gradeContext,
    grades,
    sanitizedDisciplines,
    areaMetadata.isBoulder
  ).toString()
  const url = getClimbPageFriendlyUrl(id, name)
  const displayName = decodeHtmlEntities(name)
  return (
    <li className={clx('py-2 break-inside-avoid-column break-inside-avoid', isThisRoute ? 'opacity-50' : '')}>
      <div className={clx('w-full', editMode ? 'card card-compact p-2 card-bordered bg-base-100 shadow' : '')}>
        <LinkWrapper isThisRoute={isThisRoute} url={url}>
          <div className='flex gap-x-4 flex-nowrap w-full'>
            <ListBullet index={index} disciplines={disciplines} />
            <div className='w-full'>
              <div className='flex justify-between'>
                <div className={clx('text-base font-semibold uppercase tracking-tight', isThisRoute ? '' : 'hover:underline')}>{displayName}</div>
                <div>{gradeStr}</div>
              </div>
              <div><DisciplinesInfo disciplines={disciplines} /></div>
            </div>
          </div>
        </LinkWrapper>
      </div>
      {editMode &&
        <ClimbListMiniToolbar climbId={id} parentAreaId={areaMetadata.areaId} climbName={displayName} />}
    </li>
  )
}

const ListBullet: React.FC<{ index: number, disciplines: ClimbDisciplineRecord }> = (
  { index, disciplines }) => {
  const strictlySport = (disciplines?.sport ?? false) &&
    !((disciplines?.trad ?? false) || (disciplines?.aid ?? false))
  return (
    <div className='mt-1'>
      <div className={
        clx('rounded-full h-6 w-6 grid place-content-center text-sm text-neutral-content',
          strictlySport ? 'bg-sport-climb-cue' : 'bg-neutral')
        }
      >
        {index}
      </div>
    </div>
  )
}

const DisciplinesInfo: React.FC<{ disciplines: Partial<ClimbDisciplineRecord> }> = ({ disciplines }) => {
  const t = useTranslations()
  const tokens = disciplineTypeToDisplay(disciplines)
  return (
    <div className={clx('text-secondary text-xs', tokens.length === 0 ? 'italic text-error' : '')}>
      {tokens.length === 0 ? t('Common.missingDisciplines') : tokens.join(' · ')}
    </div>
  )
}

const NoClimbsEditModeCTA: React.FC = () => {
  const t = useTranslations()
  return (
    <div className='alert alert-info text-sm'>{t('Edit.addFirst')}</div>
  )
}

const NoClimbsCTA: React.FC<{ areaId: string }> = ({ areaId }) => {
  const t = useTranslations()
  return (
    <div className='alert alert-info text-sm'>
      {t('Edit.noClimbs')}
      <a href={`/editArea/${areaId}/manageClimbs`} className='btn btn-sm btn-solid btn-accent'>
        {t('Common.addClimbs')}
      </a>
    </div>
  )
}

const LinkWrapper: React.FC<{ isThisRoute: boolean, url: string, children: React.ReactNode }> = ({ isThisRoute, url, children }) => {
  return (
    <>
      {isThisRoute ? <>{children} </> : <Link href={url}>{children}</Link>}
    </>
  )
}
