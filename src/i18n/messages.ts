import { hasLocale } from 'next-intl'
import { routing } from './routing'
import en from '../../messages/en.json'
import es from '../../messages/es.json'

export function getCatalog (requested?: string): { locale: typeof routing.locales[number], messages: typeof en } {
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  if (locale === 'en') return { locale, messages: en }
  const messages = {
    Search: { ...en.Search, ...es.Search },
    Navigation: { ...en.Navigation, ...es.Navigation },
    Metadata: { ...en.Metadata, ...es.Metadata }
  }
  return { locale, messages }
}
