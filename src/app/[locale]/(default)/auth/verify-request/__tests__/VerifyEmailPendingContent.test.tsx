import React from 'react'
import { toast } from 'react-toastify'
import axios from 'axios'
import { screen, waitFor, act } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useSession, signIn } from 'next-auth/react'
import { VerifyEmailPendingContent } from '../VerifyEmailPendingContent'

const mockReplace = jest.fn()
const mockSearchParams = new Map([['session_token', 'test-token-123']])

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({ status: 'unauthenticated' })),
  signIn: jest.fn()
}))

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ replace: mockReplace })),
  useSearchParams: jest.fn(() => ({
    get: (key: string) => mockSearchParams.get(key)
  }))
}))

jest.mock('react-toastify', () => ({ toast: { error: jest.fn(), success: jest.fn() } }))

jest.mock('axios', () => ({
  get: async () => await Promise.resolve({ data: { auth0UserId: 'test-user' } }),
  post: jest.fn()
}))

describe('VerifyEmailPendingContent', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('explains email verification in Spanish', () => {
    render(<VerifyEmailPendingContent />, 'es')
    expect(screen.getByText(/Busca el correo de verificación/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reenviar el correo de verificación' })).toBeEnabled()
  })

  it('explains expired verification links and resend failures in Spanish', async () => {
    mockSearchParams.delete('session_token')
    const view = render(<VerifyEmailPendingContent />, 'es')
    const resend = screen.getByRole('button', { name: 'Reenviar el correo de verificación' })
    await act(async () => { resend.click() })
    expect(toast.error).toHaveBeenCalledWith('La sesión ha caducado. Vuelve a iniciar sesión.')
    expect(axios.post).not.toHaveBeenCalled()

    mockSearchParams.set('session_token', 'test-token-123')
    jest.mocked(axios.post).mockRejectedValueOnce(new Error('offline'))
    view.rerender(<VerifyEmailPendingContent />)
    await act(async () => { resend.click() })
    expect(toast.error).toHaveBeenCalledWith('No se pudo enviar el correo de verificación. Vuelve a iniciar sesión.')
    expect(resend).toBeEnabled()
  })

  it('renders without crashing', () => {
    render(<VerifyEmailPendingContent />)
    expect(screen.getByText(/Look for a verification email/i)).toBeInTheDocument()
  })

  it('displays resend button', () => {
    render(<VerifyEmailPendingContent />)
    expect(screen.getByText(/Resend verification email/i)).toBeInTheDocument()
  })

  it('displays login link', () => {
    render(<VerifyEmailPendingContent />)
    expect(screen.getByText(/Already verified\? Login/i)).toBeInTheDocument()
  })

  it('redirects when user becomes authenticated', async () => {
    const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>
    mockedUseSession.mockReturnValue({ status: 'authenticated' } as any)

    render(<VerifyEmailPendingContent />)

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/')
    })
  })

  it('calls signIn when login button is clicked', async () => {
    const mockedSignIn = signIn as jest.MockedFunction<typeof signIn>

    render(<VerifyEmailPendingContent />)

    const loginButton = screen.getByText(/Already verified\? Login/i)

    await act(async () => {
      loginButton.click()
    })

    await waitFor(() => {
      expect(mockedSignIn).toHaveBeenCalledWith('auth0')
    })
  })
})
