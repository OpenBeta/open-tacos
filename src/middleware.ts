import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

export default createMiddleware(routing)

export const config = {
  matcher: [
    '/((?!api(?:/|$)|_next|_vercel|.*\\..*).*)',
    // Usernames and catalog slugs can contain dots.
    '/(en|es)?/(u|area|climb)/(.+)'
  ]
}
