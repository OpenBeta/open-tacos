import { useLocale } from 'next-intl'
import useMyProfileUrl from '@/js/hooks/useMyProfileUrl'
import { getPathname } from './navigation'

// While the username loads, useMyProfileUrl returns the non-localized /api/user/me redirect.
export function useProfileHref (): string {
  const locale = useLocale()
  const href = useMyProfileUrl()
  return href.startsWith('/api/') ? href : getPathname({ locale, href })
}
