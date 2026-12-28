import { createTranslator } from 'next-intl'
import { getCatalog } from '../i18n/messages'
import type { Locale } from '../i18n/routing'

// Jest runs outside the React server environment. Use the real ICU formatter and catalogs.
export const setRequestLocale = jest.fn()
export const getLocale = async (): Promise<Locale> => 'en'
export const getTranslations = async ({ locale, namespace }: { locale?: Locale, namespace?: 'Metadata' } = {}): Promise<any> =>
  createTranslator({ ...getCatalog(locale), namespace })
