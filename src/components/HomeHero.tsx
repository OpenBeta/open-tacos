import { useTranslations } from 'next-intl'
import StatsPanel, { StatsPanelProps } from './ui/StatsPanel'
import type { JSX } from 'react'
interface HomeHeroProps {
  statsProps: StatsPanelProps
}

interface ResponsiveScreenProps {
  statsProps: StatsPanelProps
}

const HomeHero = ({ statsProps }: HomeHeroProps): JSX.Element => {
  return (
    <>
      <LargeScreen statsProps={statsProps} />
    </>
  )
}
const LargeScreen = ({ statsProps }: ResponsiveScreenProps): JSX.Element => {
  const t = useTranslations()
  return (
    <div className='hidden lg:home-hero'>
      <div className='absolute flex items-center justify-end top-0 w-full h-full gap-x-4' style={{ background: 'rgba(0,0,0,0.35)' }}>
        <section className='flex flex-col items-center pr-16'>
          <h1 className='text-white'>{t('Home.wiki')}</h1>
          <StatsPanel className='px-32 py-4' {...statsProps} />
        </section>
      </div>
    </div>
  )
}

export default HomeHero
