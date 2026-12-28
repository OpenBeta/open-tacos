import { hasLocale } from 'next-intl'
import { routing } from './routing'
import en from '../../messages/en.json'
import es from '../../messages/es.json'

export function getCatalog (requested?: string): { locale: typeof routing.locales[number], messages: typeof en } {
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  if (locale === 'en') return { locale, messages: en }
  const messages = Object.fromEntries(Object.entries(en).map(([key, defaults]) => [
    key, { ...defaults, ...es[key as keyof typeof es] }
  ])) as typeof en
  return { locale, messages }
}
