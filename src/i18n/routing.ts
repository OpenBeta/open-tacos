import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['en', 'es'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  localeCookie: { maxAge: 60 * 60 * 24 * 365 }
})

export type Locale = typeof routing.locales[number]
export interface LocaleProps {
  params: Promise<{ locale: string }>
}
