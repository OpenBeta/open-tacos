import { getTranslations } from 'next-intl/server'
import { Metadata } from 'next'
import { DashboardPageProps, getPageDataForEdit } from '../general/page'
import { PageContainer, SectionContainer } from '../../../components/AreaAndClimb/EditAreaContainers'
import { SortAreasForm } from './components/sorting/SortAreasForm'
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
      title: t('Edit.childrenTitle', { name: displayAreaName })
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
  const { uuid, children } = area
  const canEditLeaves = !area.metadata.leaf
  return (
    <PageContainer>
      <SectionContainer id='sortChildAreas'>
        <SortAreasForm parentAreaId={uuid} areas={children} canEdit={canEditLeaves} />
      </SectionContainer>
    </PageContainer>
  )
}
