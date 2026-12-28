import { getTranslations } from 'next-intl/server'
import { Metadata } from 'next'
import { DashboardPageProps, getPageDataForEdit } from '../general/page'
import { TopoEditor } from './components/TopoEditor'
import { PageContainer } from '../../../components/AreaAndClimb/EditAreaContainers'
import { notFound } from 'next/navigation'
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
      title: t('Edit.topoTitle', { name: displayAreaName })
    }
  } catch {
    return {}
  }
}

export default async function EditToposPage ({ params }: DashboardPageProps): Promise<any> {
  const t = await getTranslations()
  const { slug } = await params
  const pageDataForEdit = await getPageDataForEdit(slug)
  if (pageDataForEdit == null || pageDataForEdit.area == null) {
    notFound()
  }

  const { area } = pageDataForEdit

  return (
    <PageContainer>
      {area.metadata.leaf ? <TopoEditor area={area} /> : <div className='mx-auto bg-amber-100 border-amber-200 border-2 border-solid rounded text-lg mt-10 p-4'>{t('Edit.needRoutes')}</div>}
    </PageContainer>
  )
}
