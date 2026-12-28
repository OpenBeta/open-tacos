import { getTranslations } from 'next-intl/server'
import type { LocaleProps } from '@/i18n/routing'
import { requireLocale } from '@/i18n/requireLocale'
import { Metadata } from 'next'
import { VerifyEmailPendingContent } from './VerifyEmailPendingContent'

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale })
  return {
    title: t('Auth.pending')
  }
}

// Force dynamic rendering since page uses searchParams
export const dynamic = 'force-dynamic'

export default function VerifyEmailPendingPage (): React.JSX.Element {
  return <VerifyEmailPendingContent />
}
