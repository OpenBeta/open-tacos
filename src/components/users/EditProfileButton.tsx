import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

import forOwnerOnly from '@/js/auth/forOwnerOnly'

import type { JSX } from 'react'

function EditProfileButton (): JSX.Element {
  const t = useTranslations()
  return (
    <Link href='/account/edit-profile' className='btn btn-xs md:btn-sm btn-outline'>
      {t('Auth.profile')}
    </Link>
  )
}

export default forOwnerOnly(EditProfileButton)
