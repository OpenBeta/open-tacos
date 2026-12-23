import { act, renderHook } from '@testing-library/react'
import { useRouter } from 'next/router'
import { useSession } from 'next-auth/react'
import useReturnToProfile from '../useReturnToProfile'

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

const mockedUseRouter = useRouter as jest.Mock
const mockedUseSession = useSession as jest.Mock

describe('useReturnToProfile', () => {
  const push = jest.fn()

  beforeEach(() => {
    push.mockReset()
    mockedUseRouter.mockReturnValue({ push, asPath: '/area/some-area' })
    mockedUseSession.mockReturnValue({
      data: { user: { metadata: { nick: 'climber_1' } } }
    })
  })

  it('navigates to the user profile from another page', async () => {
    const { result } = renderHook(() => useReturnToProfile())

    await act(async () => {
      await result.current.toMyProfile()
    })

    expect(push).toHaveBeenCalledWith('/u/climber_1')
  })

  it('does nothing when already on the user profile page', async () => {
    mockedUseRouter.mockReturnValue({ push, asPath: '/u/climber_1' })
    const { result } = renderHook(() => useReturnToProfile())

    await act(async () => {
      await result.current.toMyProfile()
    })

    expect(push).not.toHaveBeenCalled()
  })

  it('does nothing when the session has no nickname', async () => {
    mockedUseSession.mockReturnValue({ data: null })
    const { result } = renderHook(() => useReturnToProfile())

    await act(async () => {
      await result.current.toMyProfile()
    })

    expect(push).not.toHaveBeenCalled()
  })
})
