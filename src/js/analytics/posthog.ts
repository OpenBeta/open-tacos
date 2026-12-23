import posthog from 'posthog-js'

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com'

let initialized = false

// Profile paths contain usernames, so omit them along with private account routes.
export const isAnalyticsRouteAllowed = (pathname: string): boolean =>
  !/^\/(auth|login|account|api|u)(\/|$)/i.test(pathname)

/**
 * Whether analytics is configured. When no project key is set (local dev, forks, CI)
 * analytics is a complete no-op.
 */
export const isAnalyticsEnabled = (): boolean =>
  typeof window !== 'undefined' && POSTHOG_KEY != null && POSTHOG_KEY !== ''

/**
 * Initialize PostHog with memory-only persistence and explicit event capture.
 * Configuration by the site operator is not visitor consent.
 * Safe to call multiple times.
 */
export const initAnalytics = (): void => {
  if (initialized || !isAnalyticsEnabled() || !isAnalyticsRouteAllowed(window.location.pathname)) return
  posthog.init(POSTHOG_KEY as string, {
    api_host: POSTHOG_HOST,
    // No cookies/localStorage: nothing is stored on the visitor's device
    persistence: 'memory',
    // Only send the events we explicitly choose (stay within the free tier)
    autocapture: false,
    capture_pageview: false, // we capture page views manually on route change
    capture_pageleave: false,
    disable_session_recording: true,
    respect_dnt: true,
    person_profiles: 'never',
    save_referrer: false,
    save_campaign_params: false,
    // These SDK properties can retain URLs from earlier, sensitive routes.
    property_denylist: ['$referrer', '$initial_referrer', '$initial_current_url', '$session_entry_url'],
    before_send: (event) => {
      // Apply the same protection to SDK-enriched custom events, not just pageviews.
      const currentUrl = event?.properties?.$current_url
      if (typeof currentUrl !== 'string') return null
      try {
        const url = new URL(currentUrl)
        if (!isAnalyticsRouteAllowed(url.pathname)) return null
        event.properties.$current_url = url.origin + url.pathname
        return event
      } catch {
        return null
      }
    }
  })
  initialized = true
}

/**
 * Track a custom event. No-op unless analytics is configured.
 */
export const trackEvent = (name: string, properties?: Record<string, unknown>): void => {
  if (!initialized || !isAnalyticsRouteAllowed(window.location.pathname)) return
  posthog.capture(name, properties)
}
