/**
 * @jest-environment jsdom
 */
jest.mock('posthog-js', () => ({ __esModule: true, default: { init: jest.fn(), capture: jest.fn() } }))

describe('analytics', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    jest.resetModules()
    jest.clearAllMocks()
    process.env = { ...OLD_ENV }
    window.history.replaceState({}, '', '/')
  })

  afterAll(() => {
    process.env = OLD_ENV
  })

  it('is a no-op when no project key is set', async () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY
    const posthog = (await import('posthog-js')).default
    const { initAnalytics, trackEvent, isAnalyticsEnabled } = await import('../posthog')
    initAnalytics()
    trackEvent('search_opened')
    expect(isAnalyticsEnabled()).toBe(false)
    expect(posthog.init).not.toHaveBeenCalled()
    expect(posthog.capture).not.toHaveBeenCalled()
  })

  it('initializes cookieless and captures events when a key is set', async () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test'
    const posthog = (await import('posthog-js')).default
    const { initAnalytics, trackEvent } = await import('../posthog')
    initAnalytics()
    initAnalytics()
    expect(posthog.init).toHaveBeenCalledTimes(1)
    expect((posthog.init as jest.Mock).mock.calls[0][1]).toMatchObject({
      persistence: 'memory',
      autocapture: false,
      api_host: 'https://eu.i.posthog.com',
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      respect_dnt: true,
      person_profiles: 'never',
      save_referrer: false,
      save_campaign_params: false,
      property_denylist: expect.arrayContaining([
        '$referrer', '$initial_referrer', '$initial_current_url', '$session_entry_url'
      ])
    })
    trackEvent('search_opened', { variant: 'XSearch' })
    expect(posthog.capture).toHaveBeenCalledWith('search_opened', { variant: 'XSearch' })
  })

  it.each(['$pageview', 'search_opened'])('sanitizes SDK-enriched URLs for %s', async (name) => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test'
    const posthog = (await import('posthog-js')).default
    const { initAnalytics } = await import('../posthog')
    initAnalytics()
    const beforeSend = (posthog.init as jest.Mock).mock.calls[0][1].before_send
    const event = {
      event: name,
      properties: {
        $current_url: 'https://openbeta.io/areas?session_token=secret&username=private#token',
        variant: 'XSearch'
      }
    }
    expect(beforeSend(event)).toEqual({
      event: name,
      properties: { $current_url: 'https://openbeta.io/areas', variant: 'XSearch' }
    })
    expect(beforeSend({ properties: { $current_url: 'invalid' } })).toBeNull()
    expect(beforeSend({ properties: {} })).toBeNull()
    expect(beforeSend({})).toBeNull()
  })

  it.each([
    '/auth', '/auth/verify-request', '/login', '/login/', '/account',
    '/account/edit-profile', '/api', '/api/user/me', '/u', '/u/private/ticks'
  ])('does not initialize or capture events on %s', async (pathname) => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test'
    const posthog = (await import('posthog-js')).default
    const { initAnalytics, trackEvent } = await import('../posthog')
    window.history.replaceState({}, '', pathname + '?session_token=secret#token')
    initAnalytics()
    trackEvent('search_opened')
    expect(posthog.init).not.toHaveBeenCalled()
    expect(posthog.capture).not.toHaveBeenCalled()

    window.history.replaceState({}, '', '/')
    initAnalytics()
    const beforeSend = (posthog.init as jest.Mock).mock.calls[0][1].before_send
    expect(beforeSend({ properties: { $current_url: window.location.origin + pathname + '?session_token=secret' } })).toBeNull()

    window.history.replaceState({}, '', pathname)
    trackEvent('search_opened')
    expect(posthog.capture).not.toHaveBeenCalled()
  })

  it.each(['/', '/areas', '/login-help', '/accounting', '/updates'])('allows public route %s', async (pathname) => {
    const { isAnalyticsRouteAllowed } = await import('../posthog')
    expect(isAnalyticsRouteAllowed(pathname)).toBe(true)
  })
})
