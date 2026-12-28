import { getTranslations } from 'next-intl/server'
import type { LocaleProps } from '@/i18n/routing'
import { requireLocale } from '@/i18n/requireLocale'
import { ReactElement } from 'react'
import { Metadata } from 'next'

import { getChangeHistoryServerSide } from '@/js/graphql/contribAPI'
import RecentChangeHistory from '@/components/edit/RecentChangeHistory'

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale })
  return {
    title: t('Edit.contribute'),
    description: t('Edit.contributeDescription')
  }
}

export const revalidate = 1800

export default async function Page (): Promise<ReactElement<any>> {
  const t = await getTranslations()
  const history = await getChangeHistoryServerSide()
  return (
    <section className='max-w-lg mx-auto w-full'>
      <h2 className='px-4 sm:px-0'>{t('Edit.history')}</h2>
      <RecentChangeHistory history={history} />
    </section>
  )
}
