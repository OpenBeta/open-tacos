import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useRouter } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { UserCircleIcon, ChatCircleDotsIcon, GearIcon, ChartBarIcon, GiftIcon } from '@phosphor-icons/react/dist/ssr'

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
 * @deprecated
 */
export default function ProfileNavButton ({ isMobile = true }: ProfileNavButtonProps): JSX.Element | null {
  const t = useTranslations()
  const router = useRouter()
  const { status } = useSession()
  const profileUrl = useMyProfileUrl()
  if (status === 'authenticated') {
    if (isMobile) {
      return (
        <Link href={profileUrl} legacyBehavior>
          <button className='inline-flex btn btn-ghost btn-square'>
            <UserCircleIcon className='stroke-1 stroke-white w-8 h-8' />
          </button>
        </Link>
      )
    }
    return (
      <div className='block relative'>
        <DropdownMenu>
          <DropdownTrigger asChild>
            <button className='btn btn-outline btn-accent gap-2'>
              <UserCircleIcon className='w-6 h-6 rounded-full' />
              <span className='mt-0.5'>{t('Common.profile')}</span>
            </button>
          </DropdownTrigger>

          <DropdownContent>
            <DropdownItem
              icon={<ChartBarIcon className='w-4 h-4' />}
              text={<><span className='font-medium'>{t('Common.dashboard')} </span><sup className='badge badge-sm badge-primary'>Beta</sup></>}
              onSelect={() => { void router.push(profileUrl) }}
            />

            <DropdownItem
              icon={<UserCircleIcon className='w-4 h-4' />}
              text={t('Common.profile')}
              onSelect={() => { void router.push(profileUrl) }}
            />

            <DropdownSeparator />

            <DropdownItem
              icon={<GearIcon className='w-4 h-4' />}
              text={t('Common.settings')}
              onSelect={() => { void router.push('/account/edit-profile') }}
            />

            <DropdownItem
              text={t('Common.logout')}
              onSelect={() => {
                sessionStorage.setItem('editMode', 'false')
                void signOut({ callbackUrl: `${window.origin}/api/auth/logout` })
              }}
            />
            <DropdownSeparator />

            <DropdownItem text={t('Common.about')} onSelect={() => { void router.push('/about') }} />
            <DropdownItem text={t('Common.documentation')} onSelect={() => { void router.push('https://docs.openbeta.io') }} />
            <DropdownItem text={t('Common.blog')} onSelect={() => { void router.push('https://openbeta.io/blog') }} />

            <DropdownSeparator />

            <DropdownItem
              icon={<GiftIcon className='w-4 h-4' />}
              text={t('Common.buyShirts')}
              className='text-accent'
              onSelect={() => { void router.push('https://opencollective.com/openbeta/contribute/t-shirt-31745') }}
            />
            <DropdownSeparator />

            <DropdownItem
              icon={<GitHubIcon className='w-4 h-4' />}
              text='GitHub'
              onSelect={() => { void router.push('https://github.com/OpenBeta/open-tacos') }}
            />
            <DropdownItem
              icon={<ChatCircleDotsIcon className='w-4 h-4' />}
              text={t('Common.discord')}
              onSelect={() => { void router.push(DISCORD_INVITE_URL) }}
            />
          </DropdownContent>
        </DropdownMenu>
      </div>
    )
  }

  return null
}
