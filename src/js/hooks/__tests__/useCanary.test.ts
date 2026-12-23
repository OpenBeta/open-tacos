import { renderHook } from '@testing-library/react'
import { useRouter } from 'next/router'
import useCanary from '../useCanary'

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))

const mockedUseRouter = useRouter as jest.Mock

describe('useCanary', () => {
  beforeEach(() => {
    localStorage.clear()
    mockedUseRouter.mockReset()
  })

  it('enables canary when ?next=true and persists the flag', () => {
    mockedUseRouter.mockReturnValue({ query: { next: 'true' } })

    const { result } = renderHook(() => useCanary())

    expect(result.current).toBe(true)
    expect(localStorage.getItem('canary')).toBe('true')
  })

  it('disables canary when ?next=false and persists the flag', () => {
    mockedUseRouter.mockReturnValue({ query: { next: 'false' } })

    const { result } = renderHook(() => useCanary())

    expect(result.current).toBe(false)
    expect(localStorage.getItem('canary')).toBe('false')
  })

  it('reads the persisted canary flag when no query parameter is present', () => {
    mockedUseRouter.mockReturnValue({ query: {} })

    localStorage.setItem('canary', 'true')
    const enabled = renderHook(() => useCanary())
    expect(enabled.result.current).toBe(true)

    localStorage.setItem('canary', 'false')
    const disabled = renderHook(() => useCanary())
    expect(disabled.result.current).toBe(false)

    localStorage.removeItem('canary')
    const unset = renderHook(() => useCanary())
    expect(unset.result.current).toBe(false)
  })
})
