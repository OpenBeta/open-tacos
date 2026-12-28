import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { validate } from 'uuid'
import { Metadata } from 'next'
import { ArrowCircleRight } from '@phosphor-icons/react/dist/ssr'

import { AreaPageDataProps, getAreaForEdit } from '@/js/graphql/getAreaRSC'
import { AreaNameForm } from './components/AreaNameForm'
import { AreaDescriptionForm } from './components/AreaDescriptionForm'
import { AreaLocationForm } from './components/AreaLocationForm'
import { AreaLatLngForm } from './components/AreaLatLngForm'
import { AddAreaForm } from './components/AddAreaForm'
import { AreaListForm } from './components/AreaList'
import { AreaTypeForm } from './components/AreaTypeForm'
import { PageContainer, SectionContainer } from '../../../components/AreaAndClimb/EditAreaContainers'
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
    return {
      title: t('Edit.areaTitle', { name: decodeHtmlEntities(areaName) })
    }
  } catch {
    return {}
  }
}

export interface DashboardPageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function AreaEditPage ({ params }: DashboardPageProps): Promise<any> {
  const t = await getTranslations()
  const { slug } = await params
  const pageDataForEdit = await getPageDataForEdit(slug)
  if (pageDataForEdit == null || pageDataForEdit.area == null) {
    notFound()
  }

  const { area } = pageDataForEdit
  const {
    areaName, uuid, ancestors, pathTokens, children,
    content: { description, areaLocation },
    metadata: { lat, lng, leaf }
  } = area

  const canAddClimbs = leaf && children.length === 0

  return (
    <PageContainer>
      <SectionContainer id='general'>
        <AreaNameForm initialValue={areaName} uuid={uuid} />
      </SectionContainer>

      <SectionContainer id='description'>
        <AreaDescriptionForm initialValue={description} uuid={uuid} />
      </SectionContainer>

      {leaf &&
        <SectionContainer id='areaLocation'>
          <AreaLocationForm initialValue={areaLocation} uuid={uuid} />
        </SectionContainer>}

      <SectionContainer id='location'>
        <AreaLatLngForm initLat={lat} initLng={lng} uuid={uuid} isLeaf={leaf} areaName={areaName} />
      </SectionContainer>

      <SectionContainer id='areaType'>
        <AreaTypeForm area={area} />
      </SectionContainer>

      <SectionContainer id='addArea'>
        <AddAreaForm area={area} />
      </SectionContainer>

      {!leaf &&
        <SectionContainer id='children'>
          <AreaListForm
            areaName={areaName}
            uuid={uuid}
            ancestors={ancestors}
            pathTokens={pathTokens}
            areas={children}
          />
        </SectionContainer>}

      <SectionContainer id='manageClimbs'>
        <div className='card card-bordered border-base-300 /40 overflow-hidden w-full bg-base-100'>
          <div className='card-body'>
            <h4 className='font-semibold text-2xl'>{t('Edit.manageRoutes')}</h4>
            {canAddClimbs
              ? (
                <div className='alert'>
                  <a href={`/editArea/${uuid}/manageClimbs`} className='btn btn-link'>{t('Edit.managePage')} <ArrowCircleRight size={20} /></a>
                </div>
                )
              : <div className='alert'>{t('Edit.addToCrag')} </div>}
          </div>
        </div>
      </SectionContainer>
    </PageContainer>
  )
}

export const getPageDataForEdit = async (pageSlug: string): Promise<AreaPageDataProps> => {
  if (pageSlug == null) notFound()

  if (!validate(pageSlug)) {
    notFound()
  }

  const pageData = await getAreaForEdit(pageSlug)
  if (pageData == null || pageData.area == null) {
    notFound()
  }
  return pageData
}
