import { useNavigationLanguage } from '@/js/navigation/NavigationLanguage'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession, signIn, signOut } from 'next-auth/react'
import { UserCircleIcon, HandHeartIcon, ChatCircleDotsIcon, GearIcon, ChartBarIcon, GiftIcon } from '@phosphor-icons/react/dist/ssr'

import { DropdownMenu, DropdownTrigger, DropdownContent, DropdownItem, DropdownSeparator } from '@/components/ui/DropdownMenu'
import GitHubIcon from '@/assets/icons/github.inline.svg'
import useMyProfileUrl from '@/js/hooks/useMyProfileUrl'
import { DISCORD_INVITE_URL } from '@/js/constants'

import type { JSX } from 'react'

interface ProfileNavButtonProps {
  isMobile?: boolean
}

/**
 * Render user dropdown menu if the user has logged in.  Return null otherwise.
 */
export default function AuthenticatedProfileNavButton ({ isMobile = true }: ProfileNavButtonProps): JSX.Element | null {
  const { text } = useNavigationLanguage()
  const router = useRouter()
  const { status } = useSession()
  const profileUrl = useMyProfileUrl()
  if (status === 'authenticated') {
    if (isMobile) {
      return (
        <Link href={profileUrl}>
          <button className='inline-flex btn btn-ghost btn-square'>
            <UserCircleIcon className='stroke-1 w-8 h-8' />
          </button>
        </Link>
      )
    }
    return (
      <div className='block relative'>
        <DropdownMenu>
          <DropdownTrigger asChild>
            <button className='btn btn-primary btn-solid no-animation border-2 shadow-md'>
              <UserCircleIcon size={24} weight='fill' className='text-accent' />
              {text.profile}
            </button>
          </DropdownTrigger>

          <DropdownContent>
            <DropdownItem
              icon={<ChartBarIcon className='w-4 h-4' />}
              text={<><span className='font-medium'>{text.dashboard} </span><sup className='badge badge-sm badge-primary'>Beta</sup></>}
              onSelect={() => { void router.push(profileUrl) }}
            />

            <DropdownItem
              icon={<UserCircleIcon className='w-4 h-4' />}
              text={text.profile}
              onSelect={() => { void router.push(profileUrl) }}
            />

            <DropdownSeparator />

            <DropdownItem
              icon={<GearIcon className='w-4 h-4' />}
              text={text.account}
              onSelect={() => { void router.push('/account/edit-profile') }}
            />

            <DropdownItem
              text={text.logout}
              className='font-semibold'
              onSelect={() => {
                sessionStorage.setItem('editMode', 'false')
                void signOut({ callbackUrl: `${window.origin}/api/auth/logout` })
              }}
            />
            <DropdownSeparator />

            <DropdownItem text={text.about} onSelect={() => { void router.push('/about') }} />
            <DropdownItem text={text.forums} onSelect={() => { void router.push('https://community.openbeta.io/') }} />
            <DropdownItem text={text.documentation} onSelect={() => { void router.push('https://docs.openbeta.io') }} />
            <DropdownItem text='Blog' onSelect={() => { void router.push('https://openbeta.io/blog') }} />

            <DropdownSeparator />

            <DropdownItem
              icon={<GiftIcon className='w-4 h-4' />}
              text={text.buyShirts}
              className='text-accent'
              onSelect={() => { void router.push('https://opencollective.com/openbeta/contribute/t-shirt-31745') }}
            />

            <DropdownItem
              icon={<HandHeartIcon />}
              text={text.partner}
              className='font-semibold'
              onSelect={() => { void router.push('/partner-with-us') }}
            />

            <DropdownSeparator />

            <DropdownItem
              icon={<GitHubIcon className='w-4 h-4' />}
              text='GitHub'
              onSelect={() => { void router.push('https://github.com/OpenBeta/open-tacos') }}
            />
            <DropdownItem
              icon={<ChatCircleDotsIcon className='w-4 h-4' />}
              text={text.discord}
              onSelect={() => { void router.push(DISCORD_INVITE_URL) }}
            />
          </DropdownContent>
        </DropdownMenu>
      </div>
    )
  }

  return (
    <button
      className='btn btn-solid ring-0 border-b-2 border-b-neutral shadow-md btn-accent'
      disabled={status === 'loading'}
      onClick={() => { void signIn('auth0') }}
    >
      <UserCircleIcon size={24} weight='fill' />Login
    </button>
  )
}
