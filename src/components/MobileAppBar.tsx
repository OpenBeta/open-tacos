'use client'
import { useTranslations } from 'next-intl'
import { MouseEventHandler, type JSX } from 'react'
import NextLink from 'next/link'
import { Link } from '@/i18n/navigation'
import { Popover } from '@headlessui/react'
import { List, House as HouseIcon } from '@phosphor-icons/react/dist/ssr'
import MobileNavBar from '@/components/ui/MobileNavBar'
import OpenBetaLogo from '@/assets/brand/openbeta-logo.svg'

import MobileFilterBar from '@/components/finder/filters/MobileFilterBar'
import { Button, ButtonVariant } from '@/components/ui/BaseButton'
import { signIn, signOut, useSession } from 'next-auth/react'
import ProfileNavButton from '@/components/ProfileNavButton'
import { XSearchMobile } from '@/components/search/XSearch'
import { useProfileHref } from '@/i18n/useProfileHref'

interface HeaderProps {
  includeFilters: boolean
  isTablet: boolean
}

export default function MobileAppBar ({ isTablet, includeFilters }: HeaderProps): JSX.Element {
  const { status } = useSession()
  const nav = status === 'authenticated' ? <AuthenticatedNav /> : <LoginButton />
  return (
    <>
      <MobileNavBar
        branding={<Branding />}
        home={<Home />}
        search={<XSearchMobile />}
        profile={nav}
        more={<More />}
      />
      {includeFilters && <MobileFilterBar />}
    </>
  )
}

export const AuthenticatedNav = (): JSX.Element => <ProfileNavButton />

export const AuthenticatedNav13: React.FC = () => <ProfileNavButton />

export const LoginButton = (): JSX.Element => {
  const t = useTranslations('Navigation')
  return (
    <Button
      label={t('login')}
      onClick={async () => await signIn('auth0', { callbackUrl: '/api/user/me' })}
      variant={ButtonVariant.SOLID_PRIMARY}
    />
  )
}

const Home = (): JSX.Element => {
  const t = useTranslations('Navigation')
  return (
    <Link href='/' aria-label={t('home')} className='btn btn-square btn-ghost'>
      <HouseIcon size={28} className='text-base-100' />
    </Link>
  )
}

const Branding = (): JSX.Element => {
  return (
    (
      <Link href='/' className='inline-block px-4'>
        <OpenBetaLogo className='inline-block w-6 h-6 ' />
      </Link>
    )
  )
}

export const More = (): JSX.Element => {
  const { status } = useSession()
  const t = useTranslations('Navigation')
  const profileUrl = useProfileHref()
  return (
    <Popover>
      <Popover.Button aria-label={t('more')} className='z-50 btn btn-sm btn-outline btn-square'>
        <List />
      </Popover.Button>

      <Popover.Panel className='absolute z-20 right-0 mt-2 p-6 bg-white rounded-md w-full max-w-md drop-shadow-md'>
        <div className='grid'>
          {status === 'authenticated'
            ? (
              <>
                <NextLink className='btn btn-ghost no-animation btn-block' href={profileUrl}><span className='pl-10'>{t('dashboard')}</span> <sup className='ml-2 badge badge-sm badge-primary'>Beta</sup></NextLink>
                <Link className='btn btn-ghost no-animation btn-block' href='/account/edit-profile'>{t('account')}</Link>
                <a className='btn btn-ghost no-animation btn-block' href='/' onClick={logoutHandler}>{t('logout')}</a>
              </>)
            : <a className='btn btn-accent no-animation btn-block' href='/' onClick={signInHandler}>{t('login')}</a>}
          <hr />
          <a className='btn btn-ghost no-animation btn-block text-accent' href='https://opencollective.com/openbeta/contribute/t-shirt-31745'>{t('buyShirts')}</a>
          <a className='btn btn-ghost no-animation btn-block' href='/partner-with-us'>{t('partner')}</a>
          <hr />
          <Link className='btn btn-ghost no-animation btn-block' href='/about'>{t('about')}</Link>
          <a className='btn btn-ghost no-animation btn-block' href='https://community.openbeta.io/'>{t('forums')}</a>
          <a className='btn btn-ghost no-animation btn-block' href='https://docs.openbeta.io'>{t('documentation')}</a>
          <a className='btn btn-ghost no-animation btn-block' href='https://openbeta.io/blog'>{t('blog')}</a>
          <hr />
          <a className='btn btn-ghost no-animation btn-block' href='https://github.com/OpenBeta/open-tacos'>GitHub</a>
          <a className='btn btn-outline no-animation btn-block' href={process.env.NEXT_PUBLIC_DISCORD_INVITE}>{t('discord')}</a>
        </div>
      </Popover.Panel>
    </Popover>
  )
}

const logoutHandler: MouseEventHandler = (event) => {
  event.stopPropagation()
  event.preventDefault()
  sessionStorage.setItem('editMode', 'false')
  void signOut({ callbackUrl: `${window.origin}/api/auth/logout` })
}

const signInHandler: MouseEventHandler = (event) => {
  event.stopPropagation()
  event.preventDefault()
  void signIn('auth0')
}
