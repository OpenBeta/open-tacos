import { act, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useSession, signIn } from 'next-auth/react'
import { toast } from 'react-toastify'
import { AreaType } from '../../../js/types'
import useUpdateAreasCmd from '../../../js/hooks/useUpdateAreasCmd'
import EditAreaForm from '../EditAreaForm'

const mockUpdateOneAreaCmd = jest.fn()

jest.mock('../../../app/[locale]/(default)/editArea/[slug]/general/components/AreaItem', () => ({
  EntityIcon: () => null
}))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))

jest.mock('react-toastify', () => ({
  toast: {
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn()
  }
}))

jest.mock('../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    updateOneAreaCmd: mockUpdateOneAreaCmd
  }))
}))

jest.mock('../form/AreaDesignationRadioGroup', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const actual = jest.requireActual('../form/AreaDesignationRadioGroup')
  return {
    ...actual,
    AreaDesignationRadioGroup: ({ disabled }: any) =>
      React.createElement('div', {
        'data-testid': 'area-type',
        'data-disabled': String(disabled)
      })
  }
})

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock
const mockedToast = toast as unknown as { warn: jest.Mock, error: jest.Mock, info: jest.Mock }

const areaProps = {
  uuid: 'area-1',
  areaName: 'Yosemite Valley',
  shortCode: 'YV',
  pathTokens: ['USA', 'California', 'Yosemite Valley'],
  content: { description: 'A beautiful valley' },
  children: [],
  climbs: [],
  metadata: {
    lat: 37.8651,
    lng: -119.5383,
    isBoulder: false,
    leaf: true
  },
  formRef: { current: 0 }
} as unknown as AreaType & { formRef: { current: number } }

describe('EditAreaForm', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedSignIn.mockResolvedValue(undefined)
    mockUpdateOneAreaCmd.mockResolvedValue(undefined)
  })

  it('redirects unauthenticated users and shows checking state', async () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })

    render(<EditAreaForm {...areaProps} />)

    expect(screen.getByText('Checking authorization...')).toBeInTheDocument()
    await waitFor(() => expect(mockedSignIn).toHaveBeenCalledWith('auth0'))
  })

  it('renders populated form fields and respects country/child restrictions', () => {
    const withChildren = {
      ...areaProps,
      pathTokens: ['USA'],
      children: [{ uuid: 'child-1' }],
      climbs: [{ id: 'climb-1' }]
    } as unknown as AreaType & { formRef: { current: number } }

    render(<EditAreaForm {...withChildren} />)

    expect(screen.getByRole('textbox', { name: 'Name:' })).toHaveValue('Yosemite Valley')
    expect(screen.getByRole('textbox', { name: 'Name:' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Short code:' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Latitude, longitude:' })).toHaveValue('37.8651,-119.5383')
    expect(screen.getByRole('textbox', { name: 'Description:' })).toHaveValue('A beautiful valley')
    expect(screen.getByTestId('area-type')).toHaveAttribute('data-disabled', 'true')
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith(expect.objectContaining({
      areaId: 'area-1',
      accessToken: 'token-123'
    }))
  })

  it('shows a warning when saving without edits', async () => {
    const user = userEvent.setup()
    render(<EditAreaForm {...areaProps} />)

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockedToast.warn).toHaveBeenCalledWith('Nothing to save.  Please make at least 1 edit.')
    })
    expect(mockUpdateOneAreaCmd).not.toHaveBeenCalled()
  })

  it('validates latitude/longitude input', async () => {
    const user = userEvent.setup()
    render(<EditAreaForm {...areaProps} />)

    const latlng = screen.getByRole('textbox', { name: 'Latitude, longitude:' })
    await user.clear(latlng)
    await user.type(latlng, 'not-coordinates')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Invalid coordinates. Example: 46.433333,11.85')).toBeInTheDocument()
    expect(mockUpdateOneAreaCmd).not.toHaveBeenCalled()
  })

  it('submits only dirty fields and updates the form ref after completion', async () => {
    const user = userEvent.setup()
    const formRef = { current: 0 }
    render(<EditAreaForm {...areaProps} formRef={formRef} />)

    const displayName = screen.getByRole('textbox', { name: 'Name:' })
    await user.clear(displayName)
    await user.type(displayName, 'New Valley Name')
    const latlng = screen.getByRole('textbox', { name: 'Latitude, longitude:' })
    await user.clear(latlng)
    await user.type(latlng, '46.0,11.0')
    const description = screen.getByRole('textbox', { name: 'Description:' })
    await user.clear(description)
    await user.type(description, 'Updated description')

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({
        areaName: 'New Valley Name',
        lat: 46,
        lng: 11,
        description: 'Updated description',
        uuid: 'area-1'
      })
    })

    const hookProps = mockedUseUpdateAreasCmd.mock.calls[0][0]
    act(() => {
      hookProps.onUpdateCompleted({})
    })
    expect(formRef.current).toBe(1)
  })
})
