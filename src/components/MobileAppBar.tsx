'use client'
import { useNavigationLanguage } from '@/js/navigation/NavigationLanguage'
import { MouseEventHandler, type JSX } from 'react'
import Link from 'next/link'
import { Popover } from '@headlessui/react'
import { List, House as HouseIcon } from '@phosphor-icons/react/dist/ssr'
import MobileNavBar from '@/components/ui/MobileNavBar'
import OpenBetaLogo from '@/assets/brand/openbeta-logo.svg'

import MobileFilterBar from '@/components/finder/filters/MobileFilterBar'
import { Button, ButtonVariant } from '@/components/ui/BaseButton'
import { signIn, signOut, useSession } from 'next-auth/react'
import ProfileNavButton from '@/components/ProfileNavButton'
import { XSearchMobile } from '@/components/search/XSearch'
import useMyProfileUrl from '@/js/hooks/useMyProfileUrl'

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

export const LoginButton = (): JSX.Element => (
  <Button
    label={useNavigationLanguage().text.login}
    onClick={async () => await signIn('auth0', { callbackUrl: '/api/user/me' })}
    variant={ButtonVariant.SOLID_PRIMARY}
  />)

const Home = (): JSX.Element => (
  <a href='/'>
    <button className='btn btn-square btn-ghost'>
      <HouseIcon size={28} className='text-base-100' />
    </button>
  </a>)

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
  const { text } = useNavigationLanguage()
  const profileUrl = useMyProfileUrl()
  return (
    <Popover>
      <Popover.Button as='div' className='z-50 flex center-items'>
        <button className='btn btn-sm btn-outline btn-square'><List /></button>
      </Popover.Button>

      <Popover.Panel className='absolute z-20 right-0 mt-2 p-6 bg-white rounded-md w-full max-w-md drop-shadow-md'>
        <div className='grid'>
          {status === 'authenticated'
            ? (
              <>
                <Link className='btn btn-ghost no-animation btn-block' href={profileUrl}><span className='pl-10'>{text.dashboard}</span> <sup className='ml-2 badge badge-sm badge-primary'>Beta</sup></Link>
                <a className='btn btn-ghost no-animation btn-block' href='/account/edit-profile'>{text.account}</a>
                <a className='btn btn-ghost no-animation btn-block' href='/' onClick={logoutHandler}>{text.logout}</a>
              </>)
            : <a className='btn btn-accent no-animation btn-block' href='/' onClick={signInHandler}>{text.login}</a>}
          <hr />
          <a className='btn btn-ghost no-animation btn-block text-accent' href='https://opencollective.com/openbeta/contribute/t-shirt-31745'>{text.buyShirts}</a>
          <a className='btn btn-ghost no-animation btn-block' href='/partner-with-us'>{text.partner}</a>
          <hr />
          <a className='btn btn-ghost no-animation btn-block' href='/about'>{text.about}</a>
          <a className='btn btn-ghost no-animation btn-block' href='https://community.openbeta.io/'>{text.forums}</a>
          <a className='btn btn-ghost no-animation btn-block' href='https://docs.openbeta.io'>{text.documentation}</a>
          <a className='btn btn-ghost no-animation btn-block' href='https://openbeta.io/blog'>Blog</a>
          <hr />
          <a className='btn btn-ghost no-animation btn-block' href='https://github.com/OpenBeta/open-tacos'>GitHub</a>
          <a className='btn btn-outline no-animation btn-block' href={process.env.NEXT_PUBLIC_DISCORD_INVITE}>{text.discord}</a>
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
