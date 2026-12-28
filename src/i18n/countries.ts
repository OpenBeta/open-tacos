import countries from 'i18n-iso-countries'
import english from 'i18n-iso-countries/langs/en.json'
import spanish from 'i18n-iso-countries/langs/es.json'
import type { Locale } from './routing'

countries.registerLocale(english)
countries.registerLocale(spanish)

export { countries }

export function countryLabel (name: string, locale: Locale): string {
  if (locale === 'en') return name
  const code = countries.getAlpha2Code(name, 'en')
  return code == null ? name : countries.getName(code, locale) ?? name
}
