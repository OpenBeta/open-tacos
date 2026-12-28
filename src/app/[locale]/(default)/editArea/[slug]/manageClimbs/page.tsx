import { getTranslations } from 'next-intl/server'
import { Metadata } from 'next'
import { DashboardPageProps, getPageDataForEdit } from '../general/page'
import { PageContainer, SectionContainer } from '../../../components/AreaAndClimb/EditAreaContainers'
import { AddClimbsForm } from './components/AddClimbsForm'
import { ClimbListSection } from '@/app/[locale]/(default)/area/[[...slug]]/sections/ClimbListSection'
import { SortClimbsForm } from './components/sorting/SortClimbsForm'
import { decodeHtmlEntities } from '@/js/utils'

// Opt out of caching for all data requests in the route segment
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // opt out of Nextjs version of 'fetch'

// Page metadata
export async function generateMetadata ({ params }: DashboardPageProps): Promise<Metadata> {
  const t = await getTranslations()
  try {
    const { slug } = await params
    const pageDataForEdit = await getPageDataForEdit(slug)
    if (pageDataForEdit == null || pageDataForEdit.area == null) {
      return {}
    }

    const { area: { areaName } } = pageDataForEdit
    const displayAreaName = decodeHtmlEntities(areaName)
    return {
      title: t('Edit.climbsTitle', { name: displayAreaName })
    }
  } catch {
    return {}
  }
}

export default async function AddClimbsPage ({ params }: DashboardPageProps): Promise<any> {
  const { slug } = await params
  const pageDataForEdit = await getPageDataForEdit(slug)
  if (pageDataForEdit == null || pageDataForEdit.area == null) {
    return {}
  }

  const { area } = pageDataForEdit
  const { areaName, uuid, gradeContext, metadata } = area
  const { leaf, isBoulder } = metadata
  return (
    <PageContainer>
      <SectionContainer id='leftToRight'>
        <SortClimbsForm parentAreaId={area.uuid} climbs={area.climbs} gradeContext={gradeContext} canSortClimbs={isBoulder || leaf} />
      </SectionContainer>
      <SectionContainer id='climbList'>
        <ClimbListSection area={area} editMode />
      </SectionContainer>
      <SectionContainer id='addClimbs'>
        <AddClimbsForm parentAreaName={areaName} parentAreaUuid={uuid} gradeContext={gradeContext} canAddClimbs={isBoulder || leaf} />
      </SectionContainer>
    </PageContainer>
  )
}
