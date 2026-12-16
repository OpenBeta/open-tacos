import { renderHook } from '@testing-library/react'
import { useBodyScrollLock } from '../useBodyScrollLock'

describe('useBodyScrollLock', () => {
  let scrollToSpy: jest.SpyInstance

  beforeEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 120, configurable: true })
    scrollToSpy = jest.spyOn(window, 'scrollTo').mockImplementation(() => {})
    document.body.style.position = ''
    document.body.style.top = ''
    document.body.style.width = ''
    document.body.style.overflow = ''
  })

  afterEach(() => {
    scrollToSpy.mockRestore()
  })

  it('locks body scroll while active and restores styles on unmount', () => {
    const { unmount } = renderHook(() => useBodyScrollLock(true))

    expect(document.body.style.position).toBe('fixed')
    expect(document.body.style.top).toBe('-120px')
    expect(document.body.style.width).toBe('100%')
    expect(document.body.style.overflow).toBe('hidden')

    unmount()

    expect(document.body.style.position).toBe('')
    expect(document.body.style.top).toBe('')
    expect(document.body.style.width).toBe('')
    expect(document.body.style.overflow).toBe('')
    expect(scrollToSpy).toHaveBeenCalledWith(0, 120)
  })

  it('does not change body styles when unlocked', () => {
    const { unmount } = renderHook(() => useBodyScrollLock(false))

    expect(document.body.style.position).toBe('')
    expect(document.body.style.overflow).toBe('')
    expect(scrollToSpy).not.toHaveBeenCalled()

    unmount()
  })
})
