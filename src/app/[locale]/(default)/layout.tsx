import { requireLocale } from '@/i18n/requireLocale'
import { Metadata } from 'next'
import 'maplibre-gl/dist/maplibre-gl.css'

import '@/public/fonts/fonts.css'
import '../../global.css'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { LocaleProps } from '@/i18n/routing'
import Header from './header'
import { PageFooter } from './components/PageFooter'
import { NextAuthProvider } from '@/components/auth/NextAuthProvider'
import { ReactToastifyProvider } from '@/components/toast/ReactToastifyProvider'
import { BlockingAlertUploadingInProgress } from './components/ui/GlobalAlerts'

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale, namespace: 'Metadata' })
  return {
    title: 'OpenBeta',
    description: t('description'),
    openGraph: {
      description: t('socialDescription'),
      images: '/south-africa-og.jpeg'
    },
    metadataBase: new URL('https://openbeta.io')
  }
}

export default async function DefaultLayout ({
  children, params
}: LocaleProps & { children: React.ReactNode }): Promise<React.JSX.Element> {
  setRequestLocale(requireLocale((await params).locale))
  return (
    <NextAuthProvider>
      <Header />
      <div>{children}</div>
      <PageFooter />
      <ReactToastifyProvider />
      <BlockingAlertUploadingInProgress />
    </NextAuthProvider>
  )
}
