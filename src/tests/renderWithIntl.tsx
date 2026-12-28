import { render, type RenderResult } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { getCatalog } from '../i18n/messages'
import type { Locale } from '../i18n/routing'

export function renderWithIntl (ui: React.ReactNode, locale: Locale = 'en'): RenderResult {
  return render(ui, {
    wrapper: ({ children }) => (
      <NextIntlClientProvider {...getCatalog(locale)} timeZone='UTC'>
        {children}
      </NextIntlClientProvider>
    )
  })
}
