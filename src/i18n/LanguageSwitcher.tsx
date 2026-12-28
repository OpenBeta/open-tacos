'use client'
import { hasLocale, useLocale, useTranslations } from 'next-intl'
import { getPathname, usePathname } from './navigation'
import { routing } from './routing'

export function LanguageSwitcher (): React.JSX.Element {
  const locale = useLocale()
  const t = useTranslations('Navigation')
  const pathname = usePathname()

  function switchLanguage (next: string): void {
    if (!hasLocale(routing.locales, next) || next === locale) return
    const { search, hash } = window.location
    // A document redirect preserves the fragment when middleware removes /en.
    // The explicit prefix also lets middleware update the preference cookie.
    const destination = getPathname({ href: pathname, locale: next, forcePrefix: true })
    window.location.replace(destination + search + hash)
  }

  return (
    <label className='flex flex-col gap-1'>
      {t('language')}
      <select
        className='select select-sm bg-base-100 text-base-content'
        value={locale}
        onChange={event => switchLanguage(event.target.value)}
      >
        <option lang='en' value='en'>English</option>
        <option lang='es' value='es'>Español</option>
      </select>
    </label>
  )
}
