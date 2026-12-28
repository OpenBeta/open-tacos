import { toast } from 'react-toastify'
import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import useSWR from 'swr'
import UserForm from '../UserForm'

jest.mock('react-toastify', () => ({ toast: { error: jest.fn() } }))

jest.mock('swr', () => ({
  __esModule: true,
  default: jest.fn()
}))

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn().mockResolvedValue({ data: {} })
  }
}))

jest.mock('../../ui/form/MultiSelect', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useController, useFormContext } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  return {
    __esModule: true,
    default: ({ label, name }: { label: string, name: string }) => {
      const { control } = useFormContext()
      const { field } = useController({ name, control })
      return React.createElement(
        'button',
        {
          type: 'button',
          onClick: () => field.onChange(['org_admin', 'editor'])
        },
        `${label} toggle`
      )
    }
  }
})

const mockedUseSWR = useSWR as jest.Mock
const mockedAxios = axios as unknown as { get: jest.Mock, post: jest.Mock }

const VALID_UUID = '49017dad-7baf-5fde-8078-f3a4b1230bbb'
const SECOND_UUID = '88352d11-eb85-5fde-8078-889bb1230b11'

const user = {
  user_id: 'auth0|1',
  email: 'climber@example.com',
  user_metadata: {
    nick: 'climber_1',
    orgAdminOrgIds: [VALID_UUID]
  }
} as any

describe('UserForm', () => {
  const mutate = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mockedAxios.post.mockResolvedValue({ data: {} })
    mockedUseSWR.mockReturnValue({
      data: [{ name: 'org_admin' }],
      error: null,
      mutate
    })
  })

  it('shows an error message when the user_id is missing', () => {
    render(<UserForm user={{ ...user, user_id: null }} onClose={jest.fn()} />)

    expect(screen.getByText("Can't load user. Missing user_id.")).toBeInTheDocument()
    expect(mockedUseSWR).not.toHaveBeenCalled()
  })

  it('keeps the Spanish form open and reports a failed role change', async () => {
    const actions = userEvent.setup()
    const close = jest.fn()
    mockedAxios.post.mockRejectedValueOnce(new Error('offline'))
    render(<UserForm user={user} onClose={close} />, 'es')
    await actions.click(screen.getByRole('button', { name: 'Roles: toggle' }))
    await actions.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('No se pudo guardar el usuario. Vuelve a intentarlo.'))
    expect(close).not.toHaveBeenCalled()
  })

  it('renders user details and saves dirty roles and org admin ids', async () => {
    const userEventSetup = userEvent.setup()
    const onClose = jest.fn()

    render(<UserForm user={user} onClose={onClose} />)

    expect(screen.getByRole('heading', { name: 'User Editor' })).toBeInTheDocument()
    expect(screen.getByText('auth0|1')).toBeInTheDocument()
    expect(screen.getByText('climber_1')).toBeInTheDocument()
    expect(screen.getByText('climber@example.com')).toBeInTheDocument()
    expect(mockedUseSWR).toHaveBeenCalledWith(
      '/api/basecamp/userRoles?userId=auth0|1',
      expect.any(Function)
    )

    const orgAdminInput = screen.getByRole('textbox', { name: 'Organizations to administer:' })
    await userEventSetup.clear(orgAdminInput)
    await userEventSetup.type(orgAdminInput, SECOND_UUID)
    await userEventSetup.click(screen.getByRole('button', { name: 'Roles: toggle' }))
    await userEventSetup.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(
        '/api/basecamp/userRoles?userId=auth0|1&roles=org_admin&roles=editor'
      )
      expect(mockedAxios.post).toHaveBeenCalledWith(
        `/api/basecamp/user?userId=auth0|1&orgAdminOrgIds=${SECOND_UUID}`
      )
    })
    expect(mutate).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })
})
