import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { signIn, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import ImportFromMtnProj from '../ImportFromMtnProj'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}))
jest.mock('react-toastify', () => ({
  toast: {
    info: jest.fn(),
    error: jest.fn()
  }
}))
jest.mock('../../../js/graphql/Client', () => ({
  graphqlClient: jest.fn()
}))
jest.mock('@radix-ui/react-alert-dialog', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    Cancel: ({ children, asChild, onClick }: any) => {
      if (asChild === true && React.isValidElement(children)) {
        return React.cloneElement(children as any, { onClick })
      }
      return React.createElement('button', { type: 'button', onClick }, children)
    }
  }
})
jest.mock('../../ui/micro/AlertDialogue', () => ({
  LeanAlert: ({ icon, title, description, children }: any) => (
    <div data-testid='lean-alert' data-title={typeof title === 'string' ? title : ''}>
      {icon}
      <div>{title}</div>
      <div>{description}</div>
      {children}
    </div>
  )
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseRouter = useRouter as jest.Mock
const mockedToast = toast as unknown as { info: jest.Mock, error: jest.Mock }
const mockPush = jest.fn()

describe('ImportFromMtnProj supplementary flows', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseSession.mockReturnValue({ status: 'authenticated' })
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseRouter.mockReturnValue({ push: mockPush })
    ;(global as any).fetch = jest.fn()
  })

  it('signs in unauthenticated users and validates profile URL', async () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })
    const { unmount } = render(<ImportFromMtnProj username='alice' />)
    fireEvent.click(screen.getByText('Import ticks'))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0')
    expect(screen.queryByTestId('lean-alert')).not.toBeInTheDocument()
    unmount()

    mockedUseSession.mockReturnValue({ status: 'authenticated' })
    render(<ImportFromMtnProj username='alice' />)
    fireEvent.click(screen.getByText('Import ticks'))
    expect(screen.getByTestId('lean-alert')).toHaveAttribute('data-title', 'Input your Mountain Project profile link')
    expect(screen.getByText('Cancel')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Get my ticks!'))
    expect(await screen.findByText('Please input a valid Mountain Project ID')).toBeInTheDocument()
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('handles a zero-tick response and network errors', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      json: async () => ({ count: 0 })
    })
    const { unmount } = render(<ImportFromMtnProj username='alice' />)
    fireEvent.click(screen.getByText('Import ticks'))
    fireEvent.change(screen.getByPlaceholderText('https://www.mountainproject.com/user/123456789/username'), {
      target: { value: 'https://www.mountainproject.com/user/123456789/alice' }
    })
    fireEvent.click(screen.getByText('Get my ticks!'))
    expect(await screen.findByText(/Sorry, no ticks were found/)).toBeInTheDocument()
    expect(mockedToast.error).toHaveBeenCalledWith('Sorry, no ticks were found for that user. Please check your Mountain Project ID and try again.')
    unmount()

    ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('network failure'))
    render(<ImportFromMtnProj username='alice' />)
    fireEvent.click(screen.getByText('Import ticks'))
    fireEvent.change(screen.getByPlaceholderText('https://www.mountainproject.com/user/123456789/username'), {
      target: { value: 'https://www.mountainproject.com/user/123456789/alice' }
    })
    fireEvent.click(screen.getByText('Get my ticks!'))
    expect(await screen.findByText(/Sorry, something went wrong/)).toBeInTheDocument()
    expect(mockedToast.error).toHaveBeenCalledWith('Sorry, something went wrong. Please check your network and try again.')
  })

  it('shows loading and success states, redirects and closes the alert', async () => {
    jest.useFakeTimers()
    let resolveFetch: (value: any) => void = () => {}
    ;(global.fetch as jest.Mock).mockReturnValueOnce(new Promise(resolve => {
      resolveFetch = resolve
    }))

    render(<ImportFromMtnProj username='alice' />)
    fireEvent.click(screen.getByText('Import ticks'))
    fireEvent.change(screen.getByPlaceholderText('https://www.mountainproject.com/user/123456789/username'), {
      target: { value: 'https://www.mountainproject.com/user/123456789/alice' }
    })
    fireEvent.click(screen.getByText('Get my ticks!'))
    expect(screen.getByTestId('lean-alert')).toHaveAttribute('data-title', 'Importing ticks...')
    expect(screen.getByText('Fetching ticks from Mountain Project...')).toBeInTheDocument()
    expect(mockedToast.info).not.toHaveBeenCalled()

    await act(async () => {
      resolveFetch({ json: async () => ({ count: 5 }) })
    })
    await waitFor(() => {
      expect(screen.getByTestId('lean-alert')).toHaveAttribute('data-title', 'Import Complete!')
    })
    expect(screen.getByText('5 ticks have been imported! 🎉')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to my ticks now' })).toHaveAttribute('href', '/u/alice/ticks')
    expect(mockedToast.info).toHaveBeenCalled()

    act(() => {
      jest.advanceTimersByTime(4000)
    })
    expect(mockPush).toHaveBeenCalledWith('/u/alice/ticks')
    jest.useRealTimers()
  })

  it('handles showing the how-to view and closing success alert', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      json: async () => ({ count: 3 })
    })
    render(<ImportFromMtnProj username='bob' />)
    fireEvent.click(screen.getByText('Import ticks'))
    fireEvent.change(screen.getByPlaceholderText('https://www.mountainproject.com/user/123456789/username'), {
      target: { value: 'https://www.mountainproject.com/user/123456789/bob' }
    })
    fireEvent.click(screen.getByText('Get my ticks!'))
    expect(await screen.findByText('3 ticks have been imported! 🎉')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Go to my ticks now'))
  })
})
