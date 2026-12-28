/** @jest-environment node */
import { NextRequest } from 'next/server'
import { unstable_doesMiddlewareMatch as matches } from 'next/experimental/testing/server'
import middleware, { config } from '../../middleware'

function visit (path: string, languages: string, cookie = ''): ReturnType<typeof middleware> {
  return middleware(new NextRequest('https://openbeta.io' + path, {
    headers: { 'accept-language': languages, cookie }
  }))
}

it('detects regional browser preferences and preserves query strings', () => {
  expect(visit('/about?q=a', 'fr,es-MX;q=0.9,en;q=0.5').headers.get('location')).toBe('https://openbeta.io/es/about?q=a')
})

it('keeps English URLs unprefixed for unsupported languages and invalid cookies', () => {
  const response = visit('/maps', 'de-DE', 'NEXT_LOCALE=constructor')
  expect(response.headers.get('location')).toBeNull()
  expect(response.headers.get('x-middleware-rewrite')).toBe('https://openbeta.io/en/maps')
})

it('honors explicit locale URLs and remembers the choice on subsequent visits', () => {
  const spanish = visit('/es/about', 'en-US', 'NEXT_LOCALE=en')
  expect(spanish.cookies.get('NEXT_LOCALE')?.value).toBe('es')
  expect(visit('/about', 'en-US', 'NEXT_LOCALE=es').headers.get('location')).toBe('https://openbeta.io/es/about')
  const english = visit('/en/about', 'es', 'NEXT_LOCALE=es')
  expect(english.headers.get('location')).toBe('https://openbeta.io/about')
  expect(english.cookies.get('NEXT_LOCALE')?.value).toBe('en')
  expect(visit('/about', 'es', 'NEXT_LOCALE=en').headers.get('location')).toBeNull()
})

it.each(['/api/auth/session', '/api/area/a.b', '/_next/static/app.js', '/sitemap.xml', '/image.png'])('skips %s', url => {
  expect(matches({ config, url })).toBe(false)
})

it.each(['/', '/about', '/u/a.b', '/es/u/a.b', '/area/a.b', '/es/climb/a.b'])('localizes %s', url => {
  expect(matches({ config, url })).toBe(true)
})
