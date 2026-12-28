import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getPathname } from '@/i18n/navigation'
import { useSession, signIn, signOut } from 'next-auth/react'
import { UserCircleIcon, HandHeartIcon, ChatCircleDotsIcon, GearIcon, ChartBarIcon, GiftIcon } from '@phosphor-icons/react/dist/ssr'

import { DropdownMenu, DropdownTrigger, DropdownContent, DropdownItem, DropdownSeparator } from '@/components/ui/DropdownMenu'
import GitHubIcon from '@/assets/icons/github.inline.svg'
import { useProfileHref } from '@/i18n/useProfileHref'
import { DISCORD_INVITE_URL } from '@/js/constants'

import type { JSX } from 'react'

interface ProfileNavButtonProps {
  isMobile?: boolean
}

/**
 * Render user dropdown menu if the user has logged in.  Return null otherwise.
 */
export default function AuthenticatedProfileNavButton ({ isMobile = true }: ProfileNavButtonProps): JSX.Element | null {
  const t = useTranslations('Navigation')
  const locale = useLocale()
  const router = useRouter()
  const { status } = useSession()
  const profileUrl = useProfileHref()
  if (status === 'authenticated') {
    if (isMobile) {
      return (
        <Link href={profileUrl} aria-label={t('profile')} className='inline-flex btn btn-ghost btn-square'>
          <UserCircleIcon className='stroke-1 w-8 h-8' />
        </Link>
      )
    }
    return (
      <div className='block relative'>
        <DropdownMenu>
          <DropdownTrigger asChild>
            <button className='btn btn-primary btn-solid no-animation border-2 shadow-md'>
              <UserCircleIcon size={24} weight='fill' className='text-accent' />
              {t('profile')}
            </button>
          </DropdownTrigger>

          <DropdownContent>
            <DropdownItem
              icon={<ChartBarIcon className='w-4 h-4' />}
              text={<><span className='font-medium'>{t('dashboard')} </span><sup className='badge badge-sm badge-primary'>Beta</sup></>}
              onSelect={() => { void router.push(profileUrl) }}
            />

            <DropdownItem
              icon={<UserCircleIcon className='w-4 h-4' />}
              text={t('profile')}
              onSelect={() => { void router.push(profileUrl) }}
            />

            <DropdownSeparator />

            <DropdownItem
              icon={<GearIcon className='w-4 h-4' />}
              text={t('account')}
              onSelect={() => { void router.push(getPathname({ locale, href: '/account/edit-profile' })) }}
            />

            <DropdownItem
              text={t('logout')}
              className='font-semibold'
              onSelect={() => {
                sessionStorage.setItem('editMode', 'false')
                void signOut({ callbackUrl: `${window.origin}/api/auth/logout` })
              }}
            />
            <DropdownSeparator />

            <DropdownItem text={t('about')} onSelect={() => { void router.push(getPathname({ locale, href: '/about' })) }} />
            <DropdownItem text={t('forums')} onSelect={() => { void router.push('https://community.openbeta.io/') }} />
            <DropdownItem text={t('documentation')} onSelect={() => { void router.push('https://docs.openbeta.io') }} />
            <DropdownItem text={t('blog')} onSelect={() => { void router.push('https://openbeta.io/blog') }} />

            <DropdownSeparator />

            <DropdownItem
              icon={<GiftIcon className='w-4 h-4' />}
              text={t('buyShirts')}
              className='text-accent'
              onSelect={() => { void router.push('https://opencollective.com/openbeta/contribute/t-shirt-31745') }}
            />

            <DropdownItem
              icon={<HandHeartIcon />}
              text={t('partner')}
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
              text={t('discord')}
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
      <UserCircleIcon size={24} weight='fill' />{t('login')}
    </button>
  )
}
