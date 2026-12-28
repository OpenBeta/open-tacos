import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { requireLocale } from '@/i18n/requireLocale'
import type { LocaleProps } from '@/i18n/routing'
import Dashboard from '../Dashboard'

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale })
  return { title: t('Basecamp.organizationManagement'), description: t('Basecamp.description') }
}

export default function Page (): React.JSX.Element {
  return <Dashboard section='organizations' />
}
