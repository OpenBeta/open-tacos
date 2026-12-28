import { getPathname } from './navigation'
import { routing, type Locale } from './routing'

export function languageUrls (href: string, base = 'https://openbeta.io'): Record<string, string> {
  return Object.fromEntries(routing.locales.map(locale => [locale, base + getPathname({ locale, href })]))
}

export function alternates (href: string, locale: Locale): { canonical: string, languages: Record<string, string> } {
  const languages = languageUrls(href)
  return { canonical: languages[locale], languages }
}
