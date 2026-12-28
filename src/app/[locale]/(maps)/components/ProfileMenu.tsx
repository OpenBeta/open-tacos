'use client'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { SessionProvider } from 'next-auth/react'
import { House } from '@phosphor-icons/react/dist/ssr'
import AuthenticatedProfileNavButton from '@/components/AuthenticatedProfileNavButton'

export const ProfileMenu: React.FC = () => {
  const t = useTranslations()
  return (
    <SessionProvider>
      <div className='absolute right-4 top-4 z-40'>
        <nav className='flex items-center gap-2'>
          <Link className='btn bg-base-200 hover:bg-base-300' href='/'><House size={18} />{t('Common.home')}</Link>
          <AuthenticatedProfileNavButton isMobile={false} />
        </nav>
      </div>
    </SessionProvider>
  )
}
