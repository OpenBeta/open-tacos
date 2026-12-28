import { countryLabel } from '@/i18n/countries'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { SectionContainer } from './ui/SectionContainer'
import { INTERNATIONAL_DATA, ToCCountry } from './international-data'
import { ToCAreaEntry } from './USAToC'
import { getAreaPageFriendlyUrl } from '@/js/utils'

/**
 * International table of content
 */
export const InternationalToC: React.FC = () => {
  const t = useTranslations()
  return (
    <SectionContainer header={<h2>{t('Home.international')}</h2>}>
      <div className='columns-3xs gap-x-10'>
        {
          INTERNATIONAL_DATA.map(country =>
            <CountryCard key={country.uuid} country={country} />
          )
        }
      </div>
    </SectionContainer>
  )
}

const CountryCard: React.FC<{ country: ToCCountry }> = ({ country }) => {
  const locale = useLocale()
  const { areaName, uuid, children } = country
  return (
    <div className='mb-10 break-inside-avoid-column'>
      <Link prefetch={false} href={getAreaPageFriendlyUrl(uuid, areaName)}>
        <span className=' font-semibold'>{countryLabel(areaName, locale)}</span>
      </Link>
      <hr className='mb-2 border-1 border-base-content/60' />
      <div className='flex flex-col'>
        {
          children.map(area => <ToCAreaEntry key={area.uuid} {...area} />)
        }
      </div>
    </div>
  )
}
