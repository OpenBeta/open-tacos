import { requireLocale } from '@/i18n/requireLocale'
import '@/public/fonts/fonts.css'
import '../global.css'
import { NextIntlClientProvider } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { routing, type LocaleProps } from '@/i18n/routing'

export function generateStaticParams (): Array<{ locale: string }> {
  return routing.locales.map(locale => ({ locale }))
}

export default async function RootLayout ({
  children, params
}: LocaleProps & { children: React.ReactNode }): Promise<React.JSX.Element> {
  const locale = requireLocale((await params).locale)
  setRequestLocale(locale)

  return (
    <html lang={locale} className='scroll-smooth'>
      <body className='relative'>
        <NextIntlClientProvider locale={locale}>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
