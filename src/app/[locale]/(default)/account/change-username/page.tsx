import { getTranslations } from 'next-intl/server'
import type { LocaleProps } from '@/i18n/routing'
import { requireLocale } from '@/i18n/requireLocale'
import { Metadata } from 'next'

import { UsernameChangeForm } from '@/components/users/account/UsernameChangeForm'
import { AccountLayout } from '@/components/users/account/AccountLayout'

import type { JSX } from 'react'

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale })
  return {
    title: t('Auth.username')
  }
}

export default function ChangeUsernamePage (): JSX.Element {
  return <AccountLayout form={<UsernameChangeForm />} />
}
