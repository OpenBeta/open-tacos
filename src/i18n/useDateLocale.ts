import { useLocale } from 'next-intl'
import es from 'date-fns/locale/es'
import type { Locale } from 'date-fns'

export function useDateLocale (): Locale | undefined {
  return useLocale() === 'es' ? es : undefined
}
