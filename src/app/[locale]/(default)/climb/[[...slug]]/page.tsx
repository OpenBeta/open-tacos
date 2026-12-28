import { cache } from 'react'
import { requireLocale } from '@/i18n/requireLocale'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { permanentRedirect } from '@/i18n/navigation'
import { alternates } from '@/i18n/metadata'

import { AreaCrumbs } from '@/components/breadcrumbs/AreaCrumbs'
import { DefaultPageContainer } from '../../components/ui/DefaultPageContainer'
import PhotoMontage, { UploadPhotoCTA } from '@/components/media/PhotoMontage'
import { StickyHeaderContainer } from '../../components/ui/StickyHeaderContainer'
import { parseUuidAsFirstParam, climbLeftRightIndexComparator, getFriendlySlug, getClimbPageFriendlyUrl, decodeHtmlEntities } from '@/js/utils'
import { PageWithCatchAllUuidProps } from '@/js/types/pages'
import { getClimbByIdRSC } from '@/js/graphql/getClimbRSC'
import { ClimbData } from './components/ClimbData'
import { ContentBlock } from './components/ContentBlock'
import { Summary } from '../../components/ui/Summary'
import { SiblingClimbs } from './components/SiblingClimbs'
import { LazyAreaMap } from '@/components/maps/AreaMap'
import { ClimbType, TagTargetType } from '@/js/types'
import { NeighboringRoutesNav } from '@/components/crag/NeighboringRoute'
import { AreaAndClimbPageActions } from '../../components/AreaAndClimb/AreaAndClimbPageActions'

// Share one lookup between the page and its metadata during a render.
const getClimb = cache(getClimbByIdRSC)

/**
 * Page cache settings
 */
export const revalidate = 2592000 // 30 days

// Build each catalog URL on demand and cache it separately per locale.
export function generateStaticParams (): never[] {
  return []
}

/**
 * Climb page
 */
export default async function Page ({ params }: PageWithCatchAllUuidProps): Promise<any> {
  const resolvedParams = await params
  const locale = requireLocale(resolvedParams.locale)
  setRequestLocale(locale)
  const climbId = parseUuidAsFirstParam({ params: resolvedParams })
  const climb = await getClimb(climbId)
  if (climb == null) {
    notFound()
  }

  const userProvidedSlug = getFriendlySlug(resolvedParams.slug?.[1] ?? '')

  const photoList = climb.media

  const {
    id, name, type, ancestors, pathTokens, parent
  } = climb

  const correctSlug = getFriendlySlug(name)

  if (correctSlug !== userProvidedSlug) {
    permanentRedirect({ locale, href: getClimbPageFriendlyUrl(id, name) })
  }

  let leftClimb: ClimbType | null = null
  let rightClimb: ClimbType | null = null

  const sortedClimbs = [...parent.climbs].sort(climbLeftRightIndexComparator)

  for (const [index, climb] of sortedClimbs.entries()) {
    if (climb.id === id) {
      leftClimb = (sortedClimbs[index - 1] != null) ? sortedClimbs[index - 1] : null
      rightClimb = sortedClimbs[index + 1] != null ? sortedClimbs[index + 1] : null
    }
  }

  return (
    <DefaultPageContainer
      photoGallery={
                photoList.length === 0
                  ? <UploadPhotoCTA />
                  : <PhotoMontage photoList={photoList} entityUuid={id} entityType='climb' />
        }
      pageActions={<AreaAndClimbPageActions name={decodeHtmlEntities(name)} uuid={id} targetType={TagTargetType.climb} parentUuid={parent.uuid} area={climb.parent} />}
      breadcrumbs={
        <StickyHeaderContainer>
          <AreaCrumbs pathTokens={pathTokens} ancestors={ancestors} />
        </StickyHeaderContainer>
        }
      leftRightNav={<NeighboringRoutesNav climbs={[leftClimb, rightClimb]} parentArea={parent} />}
      summary={{
        left: <ClimbData {...climb} isBoulder={type.bouldering} gradeContext={parent.gradeContext} />,
        right: <ContentBlock content={climb.content} />
      }}
      map={(
        <LazyAreaMap
          focused={null}
          selected={climb.parent.id}
          subAreas={[]}
          area={climb.parent}
        />)}
      mapContainerClass='block lg:hidden h-[90vh] w-full'
    >
      <hr className='border-1 my-8' />
      <Summary
        columns={{
          left: <SiblingClimbs parentArea={climb.parent} climbId={id} />,
          right: (
            <div id='map' className='hidden lg:min-h-[500px] lg:h-full lg:block lg:relative'>
              <LazyAreaMap
                focused={null}
                selected={climb.parent.id}
                subAreas={[]}
                area={climb.parent}
              />
            </div>)
        }}
      />
      <div className='mt-16' />
    </DefaultPageContainer>
  )
}

export async function generateMetadata ({ params }: PageWithCatchAllUuidProps): Promise<Metadata> {
  const resolvedParams = await params
  const locale = requireLocale(resolvedParams.locale)
  const climb = await getClimb(parseUuidAsFirstParam({ params: resolvedParams }))
  if (climb == null) return {}
  const t = await getTranslations({ locale, namespace: 'Metadata' })
  return {
    title: t('climbTitle', { name: decodeHtmlEntities(climb.name) }),
    alternates: alternates(getClimbPageFriendlyUrl(climb.id, climb.name), locale)
  }
}
