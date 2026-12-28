import { getTranslations } from 'next-intl/server'
import type { LocaleProps } from '@/i18n/routing'
import { requireLocale } from '@/i18n/requireLocale'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Metadata } from 'next'
import '@/public/fonts/fonts.css'
import '../../global.css'

/**
 * Root layout for `/maps` route
 */
export default function MapsRootLayout ({
  children
}: {
  children: React.ReactNode
}): any {
  return children
}

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const t = await getTranslations({ locale })
  return {
    title: t('Maps.title'),
    description: t('Maps.description'),
    openGraph: {
      description: t('Maps.social'),
      images: '/south-africa-og.jpeg'
    },
    metadataBase: new URL(`https://${process.env.VERCEL_URL ?? 'openbeta.io'}`)
  }
}
