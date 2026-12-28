import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSession } from 'next-auth/react'
import { ClimbNameForm } from '../components/ClimbNameForm'
import { ClimbDescriptionForm } from '../components/ClimbDescriptionForm'
import { ClimbLocationForm } from '../components/ClimbLocationForm'
import { ClimbProtectionForm } from '../components/ClimbProtectionForm'
import EditClimbLoading from '../loading'
import {
  CLIMB_DESCRIPTION_FORM_VALIDATION_RULES,
  CLIMB_LOCATION_FORM_VALIDATION_RULES,
  CLIMB_NAME_FORM_VALIDATION_RULES,
  CLIMB_PROTECTION_FORM_VALIDATION_RULES
} from '../validation'
import useUpdateClimbsCmd from '../../../../../../js/hooks/useUpdateClimbsCmd'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('../../../../../../js/hooks/useUpdateClimbsCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../../../../components/ui/form/MarkdownTextArea', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useController } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  return {
    MarkdownTextArea: ({ name, label, rules }: any) => {
      const { field } = useController({ name, rules })
      return React.createElement(
        'div',
        null,
        React.createElement('label', null, label),
        React.createElement('textarea', {
          ...field,
          'aria-label': name,
          value: field.value ?? ''
        })
      )
    }
  }
})

const mockedUseSession = useSession as jest.Mock
const mockedUseUpdateClimbsCmd = useUpdateClimbsCmd as jest.Mock
let mockUpdateClimbCmd: jest.Mock
let lastHookOptions: any

describe('edit climb forms', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateClimbCmd = jest.fn().mockResolvedValue(undefined)
    lastHookOptions = null
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedUseUpdateClimbsCmd.mockImplementation((options: any) => {
      lastHookOptions = options
      return { updateClimbCmd: mockUpdateClimbCmd }
    })
  })

  it('exposes climb validation rule constants', () => {
    expect(CLIMB_NAME_FORM_VALIDATION_RULES).toEqual({
      required: 'A name is required.',
      minLength: { value: 2, message: 'Minimum 2 characters.' },
      maxLength: { value: 120, message: 'Maximum 120 characters.' }
    })
    expect(CLIMB_DESCRIPTION_FORM_VALIDATION_RULES.maxLength).toEqual({
      value: 3500,
      message: 'Maximum 3500 characters.'
    })
    expect(CLIMB_LOCATION_FORM_VALIDATION_RULES.maxLength).toEqual({
      value: 3500,
      message: 'Maximum 3500 characters.'
    })
    expect(CLIMB_PROTECTION_FORM_VALIDATION_RULES.maxLength).toEqual({
      value: 800,
      message: 'Maximum 800 characters.'
    })
  })

  it('submits climb name updates', async () => {
    const user = userEvent.setup()
    render(<ClimbNameForm initialValue='Old Route' uuid='climb-1' parentId='area-1' />)

    expect(screen.getByText('Climb name')).toBeInTheDocument()
    expect(screen.getByText('Please use 120 characters at maximum.')).toBeInTheDocument()
    const input = screen.getByLabelText('This is the name of the climb.')
    expect(input).toHaveValue('Old Route')
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()

    await user.clear(input)
    await user.type(input, 'Regular Northwest Face')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{ id: 'climb-1', name: 'Regular Northwest Face' }]
      })
    })
    expect(lastHookOptions).toEqual({ parentId: 'area-1', accessToken: 'token-123' })
  })

  it('submits climb description updates', async () => {
    const user = userEvent.setup()
    render(<ClimbDescriptionForm initialValue='Old description' uuid='climb-1' parentId='area-1' />)

    expect(screen.getByText('Description')).toBeInTheDocument()
    const textarea = screen.getByLabelText('description')
    expect(textarea).toHaveValue('Old description')
    await user.clear(textarea)
    await user.type(textarea, 'New description')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{ id: 'climb-1', description: 'New description' }]
      })
    })
  })

  it('submits climb location updates', async () => {
    const user = userEvent.setup()
    render(<ClimbLocationForm initialValue='Old location' uuid='climb-1' parentId='area-1' />)

    expect(screen.getByText('Location')).toBeInTheDocument()
    const textarea = screen.getByLabelText('location')
    expect(textarea).toHaveValue('Old location')
    await user.clear(textarea)
    await user.type(textarea, 'New location')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{ id: 'climb-1', location: 'New location' }]
      })
    })
  })

  it('submits climb protection updates', async () => {
    const user = userEvent.setup()
    render(<ClimbProtectionForm initialValue='Old protection' uuid='climb-1' parentId='area-1' />)

    expect(screen.getByText('Protection')).toBeInTheDocument()
    const textarea = screen.getByLabelText('protection')
    expect(textarea).toHaveValue('Old protection')
    await user.clear(textarea)
    await user.type(textarea, 'New protection')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{ id: 'climb-1', protection: 'New protection' }]
      })
    })
  })

  it('renders loading skeletons', () => {
    const { container } = render(<EditClimbLoading />)
    expect(container.querySelector('#loading')).toBeInTheDocument()
    expect(container.querySelectorAll('.card')).toHaveLength(3)
  })
})
