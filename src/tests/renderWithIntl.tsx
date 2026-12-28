import { render, renderHook, type RenderResult, type RenderOptions } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { getCatalog } from '../i18n/messages'
import type { Locale } from '../i18n/routing'

export function intlWrapper (locale: Locale): RenderOptions['wrapper'] {
  return ({ children }) => (
    <NextIntlClientProvider {...getCatalog(locale)} timeZone='UTC'>
      {children}
    </NextIntlClientProvider>
  )
}

export function renderWithIntl (ui: React.ReactNode, locale: Locale | RenderOptions = 'en'): RenderResult {
  return render(ui, typeof locale === 'string' ? { wrapper: intlWrapper(locale) } : { wrapper: intlWrapper('en'), ...locale })
}

export const renderHookWithIntl: typeof renderHook = (callback, options) =>
  renderHook(callback, { wrapper: intlWrapper('en'), ...options })
