import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CragFeatureProperties, SimpleClimbType } from '@/components/maps/TileTypes'
import { decodeHtmlEntities, getAreaPageFriendlyUrl } from '@/js/utils'
import { EntityIcon } from '@/app/[locale]/(default)/editArea/[slug]/general/components/AreaItem'
import { BaseDrawerContent } from './Drawer'
import { MiniCarousel } from '@/components/maps/CardGallery'
import { SharePageURLButton } from '@/app/[locale]/(default)/components/SharePageURLButton'
import { usePathname } from 'next/navigation'

export const CragDrawerContent: React.FC<CragFeatureProperties> = ({ id, areaName, climbs, content: { description }, media }) => {
  const t = useTranslations()
  const displayAreaName = decodeHtmlEntities(areaName)
  const friendlyUrl = getAreaPageFriendlyUrl(id, areaName)
  const editUrl = `/editArea/${id}/general`
  const pathname = `${usePathname()}${window.location.search}`
  const isMapPage = pathname.startsWith('/maps?')

  return (
    <>
      <BaseDrawerContent
        media={<MiniCarousel mediaList={media} />}
        heading={<Link href={friendlyUrl}>{displayAreaName}</Link>}
        subheading={<Subheading id={id} totalClimbs={climbs.length} />}
        cta={<Link className='btn btn-primary btn-outline no-animation' href={editUrl}>{t('Common.editArea')}</Link>}
        share={isMapPage && <SharePageURLButton path={pathname} name='' />}
      >
        <section className='text-sm'>
          {description == null || description.trim() === ''
            ? <p className='text-secondary'>{t('Maps.noDescription')} <a className='text-accent hover:underline' href={editUrl}>{t('Maps.add')}</a></p>
            : <p>{description}</p>}
        </section>

        <hr />
        <MicroClimbList climbs={climbs} />
      </BaseDrawerContent>
    </>
  )
}

const Subheading: React.FC<{ id: string, totalClimbs: number }> = ({ id, totalClimbs }) => {
  const t = useTranslations()
  return (
    <div className='flex items-center gap-4 tracking-tight text-xs'>
      <EntityIcon type='crag' size={16} />
      <span className='uppercase flex items-center gap-1'>
        <EntityIcon type='climb' size={16} withLabel={false} />{t('Maps.climbCount', { count: totalClimbs })}
      </span>
    </div>
  )
}

const MicroClimbList: React.FC<{ climbs: SimpleClimbType[] }> = ({ climbs }) => {
  const t = useTranslations()
  return (
    <section>
      <h3 className='text-base font-semibold text-secondary'>{t('Common.climbs')}</h3>
      <ol>
        {climbs.map((climb) => {
          const url = `/climb/${climb.id}`
          return (
            <li key={climb.id} className='text-xs'>
              <Link href={url} className='hover:underline'>{decodeHtmlEntities(climb.name)}</Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export const CragHoverCardContent: React.FC<CragFeatureProperties> = ({ id, areaName, climbs }) => {
  return (
    <div className='flex flex-col gap-y-1 text-xs'>
      <a
        href={getAreaPageFriendlyUrl(id, areaName)}
        className='text-base font-medium tracking-tight hover:underline'
        onClick={(e) => e.stopPropagation()}
      >
        {decodeHtmlEntities(areaName)}
      </a>
      <Subheading id={id} totalClimbs={climbs.length} />
    </div>
  )
}
