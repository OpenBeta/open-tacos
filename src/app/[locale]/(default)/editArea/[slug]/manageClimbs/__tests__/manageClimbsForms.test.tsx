import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { FormProvider, useForm } from 'react-hook-form'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DisciplinesSelection } from '../components/DisciplinesSelection'
import { DynamicClimbInputList } from '../components/DynamicClimbInputList'
import { AddClimbsForm, type AddClimbsFormData } from '../components/AddClimbsForm'
import { ClimbListMiniToolbar } from '../components/ClimbListMiniToolbar'
import { GradeContexts } from '../../../../../../../js/grades/Grade'
import { defaultDisciplines } from '../../../../../../../js/grades/util'
import useUpdateClimbsCmd from '../../../../../../../js/hooks/useUpdateClimbsCmd'

import type { JSX } from 'react'

jest.mock('../../../../../../../js/graphql/Client', () => ({}))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}))
jest.mock('../../../../../../../js/hooks/useUpdateClimbsCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../../components/AreaAndClimb/SingleEntryForm', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useForm, FormProvider } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  return {
    SingleEntryForm: ({ title, children, submitHandler, initialValues, validationMode, alwaysEnableSubmit, keepValuesAfterReset }: any) => {
      const form = useForm({ defaultValues: initialValues })
      const handleSubmit = async (): Promise<void> => {
        await submitHandler({
          climbList: [
            { name: ' Keep Me ', grade: '5.10a', disciplines: { sport: true } },
            { name: '   ', grade: '', disciplines: defaultDisciplines() }
          ]
        })
      }
      return React.createElement(
        FormProvider,
        { ...form },
        React.createElement(
          'div',
          {
            'data-testid': 'single-entry-form',
            'data-title': title,
            'data-validation-mode': validationMode,
            'data-always-enable': String(alwaysEnableSubmit),
            'data-keep-values': String(keepValuesAfterReset)
          },
          React.createElement('h4', null, title),
          React.createElement(
            'button',
            { type: 'button', onClick: handleSubmit },
            'Submit Climb Data'
          ),
          children
        )
      )
    }
  }
})
jest.mock('../../../../../../../components/ui/MobileDialog', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const DialogContext = React.createContext<((open: boolean) => void) | undefined>(undefined)
  const MobileDialog = ({ open, onOpenChange, children }: any): any =>
    React.createElement(
      DialogContext.Provider,
      { value: onOpenChange },
      React.createElement(
        'div',
        { 'data-testid': 'mobile-dialog', 'data-open': String(open) },
        children
      )
    )
  const DialogTrigger = ({ children, ...props }: any): any => {
    const onOpenChange = React.useContext(DialogContext)
    return React.createElement(
      'button',
      { type: 'button', ...props, onClick: () => onOpenChange?.(true) },
      children
    )
  }
  const DialogContent = ({ title, children }: any): any =>
    React.createElement('div', { 'data-testid': 'dialog-content' }, React.createElement('h3', null, title), children)
  return {
    __esModule: true,
    MobileDialog,
    DialogTrigger,
    DialogContent
  }
})
jest.mock('../../../../../../../components/edit/DeleteAreaAndClimbForm', () => ({
  __esModule: true,
  default: (props: any) => (
    <button
      type='button'
      data-testid='delete-climb-form'
      data-name={props.name}
      data-uuid={props.uuid}
      data-parent-uuid={props.parentUuid}
      data-is-climb={String(props.isClimb)}
      onClick={props.onSuccess}
    >
      Delete {props.name}
    </button>
  )
}))

const mockedUseSession = useSession as jest.Mock
const mockedUseRouter = useRouter as jest.Mock
const mockedUseUpdateClimbsCmd = useUpdateClimbsCmd as jest.Mock
let mockUpdateClimbCmd: jest.Mock
const mockRefresh = jest.fn()

function DisciplinesHarness ({
  initial,
  gradeContext = GradeContexts.US
}: {
  initial?: Partial<AddClimbsFormData['climbList'][number]>
  gradeContext?: GradeContexts
}): JSX.Element {
  const form = useForm<AddClimbsFormData>({
    mode: 'onChange',
    defaultValues: {
      climbList: [{
        name: 'New Route',
        grade: '',
        disciplines: defaultDisciplines(),
        ...initial
      }]
    }
  })
  return (
    <FormProvider {...form}>
      <DisciplinesSelection index={0} formContext={form} gradeContext={gradeContext} />
    </FormProvider>
  )
}

function DynamicHarness ({
  initialName = '',
  disciplines = defaultDisciplines()
}: {
  initialName?: string
  disciplines?: any
}): JSX.Element {
  const form = useForm<AddClimbsFormData>({
    mode: 'onChange',
    defaultValues: {
      climbList: [{
        name: initialName,
        grade: '',
        disciplines
      }]
    }
  })
  return (
    <FormProvider {...form}>
      <DynamicClimbInputList parentAreaUuid='area-1' gradeContext={GradeContexts.US} />
    </FormProvider>
  )
}

describe('manageClimbs form components', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateClimbCmd = jest.fn().mockResolvedValue(undefined)
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedUseRouter.mockReturnValue({ refresh: mockRefresh })
    mockedUseUpdateClimbsHook()
  })

  function mockedUseUpdateClimbsHook (): void {
    mockedUseUpdateClimbsCmd.mockImplementation(() => ({ updateClimbCmd: mockUpdateClimbCmd }))
  }

  it('validates disciplines selection and grade input', async () => {
    const { container } = render(<DisciplinesHarness />)

    expect(screen.getByText('Disciplines:')).toBeInTheDocument()
    expect(await screen.findByText('Please select at least one discipline')).toBeInTheDocument()
    expect(screen.getByText(/Context=US/)).toBeInTheDocument()
    expect(screen.getByText(/Scale=Unknown/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeDisabled()

    const sport = screen.getByRole('checkbox', { name: 'Sport' })
    fireEvent.click(sport)
    expect(sport).toBeChecked()
    await waitFor(() => {
      expect(screen.queryByText('Please select at least one discipline')).not.toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeEnabled()
    await waitFor(() => expect(screen.queryByText(/Scale=Unknown/i)).not.toBeInTheDocument())
    expect(screen.getByText(/Scale=/)).toBeInTheDocument()

    const gradeInput = screen.getByRole('textbox')
    fireEvent.change(gradeInput, { target: { value: 'not-a-grade' } })
    expect(await screen.findByText('Invalid grade')).toBeInTheDocument()

    fireEvent.change(gradeInput, { target: { value: '' } })
    await waitFor(() => expect(screen.queryByText('Invalid grade')).not.toBeInTheDocument())

    fireEvent.change(gradeInput, { target: { value: '5.10a' } })
    await waitFor(() => expect(screen.queryByText('Invalid grade')).not.toBeInTheDocument())
    expect(container.querySelector('#climbList\\.0\\.grade')).toHaveValue('5.10a')

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(await screen.findByText('Please select at least one discipline')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeDisabled()
    expect(screen.queryByText('Invalid grade')).not.toBeInTheDocument()
  })

  it('supports Norwegian and Saxon route grade scales', async () => {
    const { unmount } = render(
      <DisciplinesHarness
        initial={{ disciplines: { ...defaultDisciplines(), sport: true } }}
        gradeContext={GradeContexts.NWG}
      />
    )
    expect(await screen.findByText(/Scale=NORWEGIAN SCALE/)).toBeInTheDocument()
    const nwgInput = screen.getByRole('textbox')
    fireEvent.change(nwgInput, { target: { value: '7-' } })
    await waitFor(() => expect(screen.queryByText('Invalid grade')).not.toBeInTheDocument())
    fireEvent.change(nwgInput, { target: { value: 'V3' } })
    expect(await screen.findByText('Invalid grade')).toBeInTheDocument()
    unmount()

    render(
      <DisciplinesHarness
        initial={{ disciplines: { ...defaultDisciplines(), sport: true } }}
        gradeContext={GradeContexts.SX}
      />
    )
    expect(await screen.findByText(/Scale=SAXON SCALE/)).toBeInTheDocument()
    const sxInput = screen.getByRole('textbox')
    fireEvent.change(sxInput, { target: { value: '7a' } })
    await waitFor(() => expect(screen.queryByText('Invalid grade')).not.toBeInTheDocument())
  })

  it('allows bouldering in partially mapped contexts and disables unsupported grades', async () => {
    const { unmount } = render(
      <DisciplinesHarness
        initial={{ disciplines: { ...defaultDisciplines(), bouldering: true } }}
        gradeContext={GradeContexts.UK}
      />
    )
    expect(await screen.findByText(/Scale=FONTAINEBLEAU/)).toBeInTheDocument()
    const boulderInput = screen.getByRole('textbox')
    fireEvent.change(boulderInput, { target: { value: '6a' } })
    await waitFor(() => expect(screen.queryByText('Invalid grade')).not.toBeInTheDocument())
    unmount()

    render(
      <DisciplinesHarness
        initial={{ disciplines: { ...defaultDisciplines(), trad: true } }}
        gradeContext={GradeContexts.UK}
      />
    )
    expect(await screen.findByText(/Scale=Unsupported/)).toBeInTheDocument()
    expect(screen.getByText('Grades for trad are not available in UK yet.')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it.each([
    'tr',
    'sport',
    'trad',
    'bouldering',
    'deepwatersolo',
    'aid',
    'ice',
    'mixed',
    'alpine',
    'snow'
  ])('derives grade validation scale for %s discipline', (discipline) => {
    const disciplines = { ...defaultDisciplines(), [discipline]: true }
    render(<DisciplinesHarness initial={{ disciplines }} />)
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0)
    expect(screen.getByText(/Scale=/)).toBeInTheDocument()
    expect(screen.queryByText('Please select at least one discipline')).not.toBeInTheDocument()
  })

  it('adds bulk climb rows and removes rows', async () => {
    const { container } = render(<DynamicHarness />)

    expect(screen.getAllByRole('textbox', { name: /^Climb #/ })).toHaveLength(1)
    expect(screen.getByLabelText('Climb #1')).toHaveValue('')
    expect(container.querySelectorAll('ul > li')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Bulk entry/ }))
    expect(screen.getAllByRole('textbox', { name: /^Climb #/ })).toHaveLength(6)
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(6)
    expect(screen.getByText('Climb name 1')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0])
    expect(screen.getAllByRole('textbox', { name: /^Climb #/ })).toHaveLength(5)

    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Bulk entry/ }))
    }
    expect(screen.getAllByRole('textbox', { name: /^Climb #/ })).toHaveLength(30)
    expect(screen.getByRole('button', { name: /Bulk entry/ })).toBeDisabled()
  })

  it('applies name validation rules when a discipline is selected and shows errors', async () => {
    render(
      <DynamicHarness
        initialName=''
        disciplines={{ ...defaultDisciplines(), sport: true }}
      />
    )
    const input = screen.getByLabelText('Climb #1')
    fireEvent.change(input, { target: { value: 'A' } })
    expect(await screen.findByText('Minimum 2 characters.')).toBeInTheDocument()
    fireEvent.change(input, { target: { value: 'Valid Route' } })
    await waitFor(() => expect(screen.queryByText('Minimum 2 characters.')).not.toBeInTheDocument())
  })

  it('submits add climbs form with non-empty climb names only', async () => {
    const { rerender } = render(
      <AddClimbsForm
        parentAreaName='Yosemite'
        parentAreaUuid='area-1'
        gradeContext={GradeContexts.US}
        canAddClimbs
      />
    )

    expect(screen.getByText('Add climbs to Yosemite area')).toBeInTheDocument()
    expect(screen.getByTestId('single-entry-form')).toHaveAttribute('data-validation-mode', 'onSubmit')
    expect(screen.getByTestId('single-entry-form')).toHaveAttribute('data-always-enable', 'true')
    expect(screen.getByTestId('single-entry-form')).toHaveAttribute('data-keep-values', 'false')
    expect(screen.getByRole('button', { name: /Bulk entry/ })).toBeInTheDocument()
    expect(mockedUseUpdateClimbsCmd).toHaveBeenCalledWith({
      parentId: 'area-1',
      accessToken: 'token-123'
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit Climb Data' }))
    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{ name: ' Keep Me ', grade: '5.10a', disciplines: { sport: true } }]
      })
    })
    expect(mockRefresh).toHaveBeenCalled()

    rerender(
      <AddClimbsForm
        parentAreaName='Yosemite'
        parentAreaUuid='area-1'
        gradeContext={GradeContexts.US}
        canAddClimbs={false}
      />
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/You can only add climbs to a crag or a boulder/)
    expect(screen.queryByRole('button', { name: /Bulk entry/ })).not.toBeInTheDocument()
  })

  it('opens delete climb dialog and closes after success', () => {
    render(<ClimbListMiniToolbar parentAreaId='area-1' climbId='climb-1' climbName='Regular Route' />)

    const dialog = screen.getByTestId('mobile-dialog')
    expect(dialog).toHaveAttribute('data-open', 'false')
    expect(screen.getByText('Delete climb')).toBeInTheDocument()
    expect(screen.getByTestId('delete-climb-form')).toHaveAttribute('data-name', 'Regular Route')
    expect(screen.getByTestId('delete-climb-form')).toHaveAttribute('data-uuid', 'climb-1')
    expect(screen.getByTestId('delete-climb-form')).toHaveAttribute('data-parent-uuid', 'area-1')
    expect(screen.getByTestId('delete-climb-form')).toHaveAttribute('data-is-climb', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(dialog).toHaveAttribute('data-open', 'true')
    fireEvent.click(screen.getByTestId('delete-climb-form'))
    expect(dialog).toHaveAttribute('data-open', 'false')
  })
})
