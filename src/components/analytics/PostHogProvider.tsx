'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { initAnalytics, isAnalyticsRouteAllowed, trackEvent } from '../../js/analytics/posthog'

/**
 * Initializes privacy-friendly analytics and records a page view on every route change.
 * Renders nothing. Does nothing unless NEXT_PUBLIC_POSTHOG_KEY is set.
 */
export default function PostHogProvider (): null {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname == null || !isAnalyticsRouteAllowed(pathname)) return
    initAnalytics()
    trackEvent('$pageview', {
      $current_url: window.location.origin + pathname
    })
  }, [pathname])

  return null
}
