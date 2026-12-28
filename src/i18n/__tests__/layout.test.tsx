/** @jest-environment node */
import { renderToStaticMarkup } from 'react-dom/server'
import { setRequestLocale } from 'next-intl/server'
import RootLayout, { generateStaticParams } from '../../app/[locale]/layout'
import UnknownRoute from '../../app/[locale]/[...rest]/page'
import request from '../request'

jest.mock('next-intl/server', () => ({
  getRequestConfig: (config: unknown) => config,
  setRequestLocale: jest.fn()
}))

it('prebuilds both languages for the root layout', () => {
  expect(generateStaticParams()).toEqual([{ locale: 'en' }, { locale: 'es' }])
})

it.each(['en', 'es'])('renders the server document in %s', async locale => {
  const element = await RootLayout({ params: Promise.resolve({ locale }), children: 'OpenBeta' })
  expect(renderToStaticMarkup(element)).toContain(`<html lang="${locale}"`)
  expect(setRequestLocale).toHaveBeenCalledWith(locale)
  const config = await request({ requestLocale: Promise.resolve(locale) })
  expect(config.locale).toBe(locale)
  expect(config.messages?.Navigation?.maps).toBe(locale === 'en' ? 'Maps' : 'Mapas')
})

it('rejects invalid route locales and unknown paths', async () => {
  await expect(RootLayout({ params: Promise.resolve({ locale: 'de' }), children: null })).rejects.toThrow(/404/)
  expect(UnknownRoute).toThrow(/404/)
})
