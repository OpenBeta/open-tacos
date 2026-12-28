import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { LocaleProps } from '@/i18n/routing'
import { requireLocale } from '@/i18n/requireLocale'
import { Link } from '@/i18n/navigation'
import { Metadata } from 'next'

import { Chat, House, GithubLogo } from '@phosphor-icons/react/dist/ssr'
import { Logo } from './(default)/header'
import { XSearchMinimal } from '@/components/search/XSearch'
import Alien from '@/assets/illustrations/alien-2-89'

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale })
  return {
    title: t('Auth.missingTitle')
  }
}

/**
 * Global 404 page
 */
export default function NotFound (): any {
  const t = useTranslations()
  return (
    <div className='narrow-page-margins'>
      <header className='py-6'>
        <Logo withText />
      </header>

      <main className='mt-8'>
        <div className='flex items-center gap-16'>
          <div className='flex flex-col gap-6 max-w-md'>
            <h1 className='text-6xl text-secondary tracking-tight font-bold'>{t('Auth.oops')}</h1>
            <h2 className='text-xl font-normal'>{t('Auth.notFound')}</h2>
            <p className='text-sm'>{t('Auth.code')}</p>

            <div>
              <p className='text-sm font-light'>{t('Auth.links')}</p>
              <ul className='menu'>
                <li className='hover:bg-transparent'><XSearchMinimal /></li>
                <li>
                  <a className='link link-hover text-sm' href={process.env.NEXT_PUBLIC_DISCORD_INVITE}><Chat />{t('Common.discord')}</a>
                </li>
                <li>
                  <a className='link link-hover text-sm' href='https://github.com/OpenBeta/open-tacos/issues'><GithubLogo />{t('Auth.issues')}</a>
                </li>
                <li>
                  <Link href='/' className='link link-hover text-sm'><House /> {t('Common.home')}</Link>
                </li>
              </ul>
            </div>
          </div>
          <div className='hidden md:block'>
            <Alien className='w-80 fill-slate-200/50' />
          </div>
        </div>
      </main>
    </div>
  )
}
