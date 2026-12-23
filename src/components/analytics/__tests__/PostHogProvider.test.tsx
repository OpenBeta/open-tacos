import React from 'react'
import { render } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import PostHogProvider from '../PostHogProvider'
import { initAnalytics, trackEvent } from '../../../js/analytics/posthog'

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }))
jest.mock('../../../js/analytics/posthog', () => ({
  ...jest.requireActual('../../../js/analytics/posthog'),
  initAnalytics: jest.fn(),
  trackEvent: jest.fn()
}))

describe('PostHogProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('tracks only the origin and pathname when the browser URL contains secrets', () => {
    window.history.replaceState({}, '', '/areas?session_token=secret&username=private#token')
    jest.mocked(usePathname).mockReturnValue('/areas')
    render(<PostHogProvider />)
    expect(initAnalytics).toHaveBeenCalledTimes(1)
    expect(trackEvent).toHaveBeenCalledWith('$pageview', {
      $current_url: window.location.origin + '/areas'
    })
  })

  it.each([null, '/auth/verify-request', '/login', '/account/edit-profile', '/api/user/me', '/u/private/ticks'])(
    'skips pageviews and initialization for %s', (pathname) => {
      jest.mocked(usePathname).mockReturnValue(pathname as string)
      render(<PostHogProvider />)
      expect(initAnalytics).not.toHaveBeenCalled()
      expect(trackEvent).not.toHaveBeenCalled()
    }
  )

  it('tracks pathname changes and skips query-only changes and sensitive routes', () => {
    jest.mocked(usePathname).mockReturnValue('/areas')
    const { rerender } = render(<PostHogProvider />)
    window.history.replaceState({}, '', '/areas?session_token=secret')
    rerender(<PostHogProvider />)
    expect(trackEvent).toHaveBeenCalledTimes(1)

    jest.mocked(usePathname).mockReturnValue('/auth/verify-request')
    rerender(<PostHogProvider />)
    expect(trackEvent).toHaveBeenCalledTimes(1)

    jest.mocked(usePathname).mockReturnValue('/search')
    rerender(<PostHogProvider />)
    expect(trackEvent).toHaveBeenCalledTimes(2)
    expect(trackEvent).toHaveBeenLastCalledWith('$pageview', {
      $current_url: window.location.origin + '/search'
    })
  })
})
