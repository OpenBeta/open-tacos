import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowRightCircleIcon } from '@heroicons/react/24/solid'
import { getUSATableOfContent } from '@/js/graphql/getPopularAreasUSA'
import { SectionContainer } from './ui/SectionContainer'
import { getAreaPageFriendlyUrl } from '@/js/utils'
import { USAStateEntry, ToCAreaEntry } from './USAStateEntry'

export { ToCAreaEntry }

/**
 * USA table of content
 */
export const USAToC: React.FC = async () => {
  const t = await getTranslations()
  const toc = await getUSATableOfContent()
  return (
    <SectionContainer
      header={
        <Link prefetch={false} href={getAreaPageFriendlyUrl('1db1e8ba-a40e-587c-88a4-64f5ea814b8e', 'usa')} className='flex flex-row items-center gap-2'>
          <h2>{t('Home.usa')}</h2><ArrowRightCircleIcon className='w-4 h-4' />
        </Link>
      }
    >
      <div className='columns-3xs gap-x-10'>
        {Array.from(toc.values()).map(state => (
          <USAStateEntry
            key={state.name}
            name={state.name}
            uuid={state.uuid}
            totalClimbs={state.totalClimbs}
            areas={state.areas}
          />
        ))}
      </div>
    </SectionContainer>
  )
}
