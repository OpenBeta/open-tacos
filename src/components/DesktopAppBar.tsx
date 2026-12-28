import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useSession, signIn } from 'next-auth/react'

import DesktopNavBar, { NavListItem } from './ui/DesktopNavBar'
import XSearch from './search/XSearch'
import DesktopFilterBar from './finder/filters/DesktopFilterBar'
import NavMenuButton from './ui/NavMenuButton'

import { ButtonVariant } from './ui/BaseButton'
import ProfileNavButton from './ProfileNavButton'
import LogoWithText from '../assets/brand/openbeta-logo-with-text.svg'
import GitHubStars from './GitHubStars'
import { DISCORD_INVITE_URL } from '../js/constants'

import type { JSX } from 'react'

interface DesktopAppBarProps {
  showFilterBar?: boolean
}

export default function DesktopAppBar ({ showFilterBar = true }: DesktopAppBarProps): JSX.Element {
  const t = useTranslations()
  const { status } = useSession()

  const navListDefault: JSX.Element[] = [
    {
      action: async () => await signIn('auth0', { callbackUrl: '/api/user/me' }),
      title: t('Common.login'),
      variant: ButtonVariant.SOLID_PRIMARY
    },
    {
      route: DISCORD_INVITE_URL,
      title: 'Discord',
      variant: ButtonVariant.OUTLINED_SECONDARY
    },
    {
      route: '/about',
      title: t('Common.about')
    },
    {
      route: 'https://opencollective.com/openbeta/contribute/t-shirt-31745',
      title: t('Common.shirts')
    },
    {
      route: 'https://docs.openbeta.io',
      title: t('Common.docs')
    }
  ].map(
    ({ action, variant, title, route }: NavListItem, index) => (
      <NavMenuButton
        key={index}
        onClick={action}
        variant={variant}
        label={title}
        to={route}
      />)
  )

  navListDefault.push(
    <GitHubStars key='gh-button' />
  )

  let navList: JSX.Element | null | JSX.Element[]
  switch (status) {
    case 'authenticated':
      navList = navListAuthenticated
      break
    default:
      navList = navListDefault
  }

  return (
    <header className='sticky top-0 z-10'>
      <DesktopNavBar
        branding={
          <Link href='/'>
            <LogoWithText className='h-[36px]' />
          </Link>
      }
        search={
          <XSearch />
      }
        navList={navList}
      />
      {showFilterBar && <DesktopFilterBar />}
    </header>
  )
}

const navListAuthenticated = (<ProfileNavButton key='dropdown' isMobile={false} />)
