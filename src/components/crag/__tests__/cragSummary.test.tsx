import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useRouter } from 'next/router'
import { useSession } from 'next-auth/react'
import { toast } from 'react-toastify'
import CragSummary, { parseLatLng } from '../cragSummary'
import useUpdateClimbsCmd from '../../../js/hooks/useUpdateClimbsCmd'
import useUpdateAreasCmd from '../../../js/hooks/useUpdateAreasCmd'

const mockNextDynamicProps: any[] = []
const mockRouterState = { asPath: '/area/area-1', replace: jest.fn() }

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('react-toastify', () => ({
  toast: {
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn()
  }
}))
jest.mock('../../../js/hooks/useUpdateClimbsCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../js/grades/Grade', () => ({
  __esModule: true,
  default: class Grade {
    toString (): string {
      return '5.10a'
    }
  },
  GradeHelper: class GradeHelper {
    getBulkValidationRules (): any { return {} }
  }
}))
jest.mock('../../edit/form/AreaDesignationRadioGroup', () => ({
  areaDesignationToForm: ({ isBoulder, leaf }: { isBoulder: boolean, leaf: boolean }) => isBoulder ? 'boulder' : leaf ? 'crag' : 'area',
  areaDesignationToDb: (attr: string) => attr === 'boulder'
    ? { isLeaf: true, isBoulder: true }
    : attr === 'crag'
      ? { isLeaf: true, isBoulder: false }
      : { isLeaf: false, isBoulder: false }
}))
jest.mock('next/dynamic', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useController } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  return {
    __esModule: true,
    default: () => (props: any) => {
      mockNextDynamicProps.push(props)
      if ('gradeHelper' in props) {
        return React.createElement('div', {
          'data-testid': 'csv-editor',
          'data-climbs': JSON.stringify(props.initialClimbs ?? [])
        })
      }
      if ('onReset' in props) {
        return React.createElement(
          'div',
          { 'data-testid': 'form-save-action', 'data-edit-mode': String(props.editMode) },
          React.createElement('button', { type: 'submit', 'data-testid': 'submit-form' }, 'Save'),
          React.createElement('button', {
            type: 'button',
            'data-testid': 'reset-form',
            onClick: () => props.onReset()
          }, 'Reset')
        )
      }
      if ('disabled' in props) {
        const { field } = useController({ name: 'areaType' })
        return React.createElement(
          'select',
          {
            'data-testid': 'area-type-select',
            'data-disabled': String(props.disabled),
            'aria-label': 'areaType',
            name: field.name,
            value: field.value ?? '',
            onChange: field.onChange,
            onBlur: field.onBlur,
            ref: field.ref
          },
          React.createElement('option', { value: 'area' }, 'Area'),
          React.createElement('option', { value: 'crag' }, 'Crag'),
          React.createElement('option', { value: 'boulder' }, 'Boulder')
        )
      }
      return React.createElement('div', { 'data-testid': 'unknown-dynamic' })
    }
  }
})
jest.mock('../StickyHeader', () => ({
  StickyHeader: ({ ancestors, pathTokens, formAction }: any) => (
    <div
      data-testid='sticky-header'
      data-ancestors={ancestors.join(',')}
      data-path={pathTokens.join('/')}
    >
      {formAction}
    </div>
  )
}))
jest.mock('../BulkEditorTooltip', () => ({
  BulkEditorTooltip: () => <div data-testid='bulk-tooltip' />,
  BulkEditorTipSheet: () => <div data-testid='bulk-tip-sheet' />
}))
jest.mock('../../edit/ArticleLastUpdate', () => ({
  ArticleLastUpdate: (props: any) => (
    <div data-testid='article-last-update' data-created={String(props.createdAt)} />
  )
}))
jest.mock('../../edit/RecentChangeHistory', () => ({
  __esModule: true,
  default: ({ history }: any) => (
    <div data-testid='recent-history' data-count={String(history.length)} />
  )
}))
jest.mock('../../ui/MobileDialog', () => ({
  MobileDialog: ({ children }: any) => <div data-testid='mobile-dialog'>{children}</div>,
  DialogTrigger: ({ children, ...rest }: any) => (
    <button type='button' {...rest}>{children}</button>
  ),
  DialogContent: ({ title, children }: any) => (
    <div data-testid='dialog-content'><h3>{title}</h3>{children}</div>
  )
}))
jest.mock('../../lco/PageBanner', () => ({
  PageBanner: ({ orgs }: any) => <div data-testid='page-banner' data-orgs={String(orgs.length)} />
}))
jest.mock('../../edit/Triggers', () => ({
  DeleteAreaTrigger: ({ areaName, areaUuid, parentUuid, disabled }: any) => (
    <div
      data-testid='delete-area-trigger'
      data-name={areaName}
      data-uuid={areaUuid}
      data-parent-uuid={parentUuid}
      data-disabled={String(disabled)}
    />
  )
}))
jest.mock('../../edit/AreaCRUD', () => ({
  AreaCRUD: ({ uuid, areaName, childAreas, editMode, onChange }: any) => (
    <div
      data-testid='area-crud'
      data-uuid={uuid}
      data-name={areaName}
      data-child-count={String(childAreas.length)}
      data-edit-mode={String(editMode)}
    >
      <button type='button' data-testid='area-crud-change' onClick={onChange}>Changed</button>
    </div>
  )
}))
jest.mock('../ClimbListPreview', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useFormContext } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  const actual = jest.requireActual('../ClimbListPreview')
  return {
    ...actual,
    ClimbListPreview: ({ editable }: any) => {
      const { setValue, getValues } = useFormContext()
      return React.createElement(
        'div',
        { 'data-testid': 'climb-list-preview', 'data-editable': String(editable) },
        React.createElement(
          'button',
          {
            type: 'button',
            'data-testid': 'rename-climb',
            onClick: () => setValue('climbList.0.name', 'Renamed Climb', { shouldDirty: true })
          },
          'Rename'
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            'data-testid': 'delete-climb',
            onClick: () => {
              const list = getValues('climbList')
              setValue('climbList', list.slice(1), { shouldDirty: true })
            }
          },
          'Delete first'
        )
      )
    }
  }
})
jest.mock('../../editor', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useController } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  const InplaceTextInput = ({ name, initialValue, editable, placeholder }: { name: string, initialValue: any, editable: boolean, placeholder: string }): any => {
    const { field } = useController({ name })
    return React.createElement(
      'div',
      { 'data-testid': `inplace-${name}`, 'data-initial': initialValue, 'data-editable': String(editable) },
      React.createElement('input', {
        'aria-label': name,
        value: field.value ?? '',
        onChange: field.onChange,
        onBlur: field.onBlur,
        disabled: !editable,
        placeholder
      })
    )
  }
  const InplaceEditor = ({ name, initialValue, editable, placeholder }: { name: string, initialValue: any, editable: boolean, placeholder: string }): any => {
    const { field } = useController({ name })
    return React.createElement(
      'div',
      { 'data-testid': `inplace-${name}`, 'data-initial': initialValue, 'data-editable': String(editable) },
      React.createElement('textarea', {
        'aria-label': name,
        value: field.value ?? '',
        onChange: field.onChange,
        onBlur: field.onBlur,
        disabled: !editable,
        placeholder
      })
    )
  }
  return { InplaceTextInput, InplaceEditor }
})
jest.mock('../../editor/EditModeToggle', () => ({
  __esModule: true,
  default: ({ onChange }: any) => (
    <button
      type='button'
      data-testid='toggle-edit-mode'
      onClick={() => onChange((prev: boolean) => !prev)}
    >
      Toggle edit
    </button>
  )
}))

const mockedUseRouter = useRouter as jest.Mock
const mockedUseSession = useSession as jest.Mock
const mockedToast = toast as unknown as { warn: jest.Mock, error: jest.Mock, info: jest.Mock }
const mockedUseUpdateClimbsCmd = useUpdateClimbsCmd as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock
let mockUpdateClimbCmd: jest.Mock
let mockDeleteClimbsCmd: jest.Mock
let mockUpdateAreaCmd: jest.Mock
let mockGetAreaByIdCmd: jest.Mock
let mockRefetch: jest.Mock

function makeClimb (id: string, name: string, leftRightIndex: number, overrides: any = {}): any {
  return {
    id,
    name,
    grades: {},
    type: { sport: true },
    metadata: { leftRightIndex },
    ...overrides
  }
}

function makeArea (overrides: any = {}): any {
  return {
    uuid: 'area-1',
    areaName: 'Yosemite Valley',
    ancestors: ['USA', 'California', 'Yosemite Valley'],
    pathTokens: ['USA', 'California', 'Yosemite Valley'],
    organizations: [{ id: 'org-1' }],
    authorMetadata: { createdAt: 1700000000000, updatedAt: null, createdByUser: 'alice', updatedByUser: null },
    content: { description: 'Beautiful valley', areaLocation: 'California' },
    metadata: { lat: 37.8, lng: -119.5, leaf: true, isBoulder: false, isDestination: false },
    climbs: [makeClimb('c2', 'Second Climb', 1), makeClimb('c1', 'First Climb', 0)],
    children: [],
    gradeContext: 'US',
    ...overrides
  }
}

describe('cragSummary', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockNextDynamicProps.length = 0
    mockRouterState.asPath = '/area/area-1'
    mockUpdateClimbCmd = jest.fn().mockResolvedValue(undefined)
    mockDeleteClimbsCmd = jest.fn().mockResolvedValue(undefined)
    mockUpdateAreaCmd = jest.fn().mockResolvedValue(undefined)
    mockRefetch = jest.fn()
    mockGetAreaByIdCmd = jest.fn(() => ({ data: undefined, refetch: mockRefetch }))
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedUseRouter.mockReturnValue({
      replace: mockRouterState.replace,
      asPath: mockRouterState.asPath
    })
    mockedUseUpdateClimbsCmd.mockReturnValue({
      updateClimbCmd: mockUpdateClimbCmd,
      deleteClimbsCmd: mockDeleteClimbsCmd
    })
    mockedUseUpdateAreasCmd.mockReturnValue({
      updateOneAreaCmd: mockUpdateAreaCmd,
      getAreaByIdCmd: mockGetAreaByIdCmd
    })
  })

  it('parses latitude/longitude pairs', () => {
    expect(parseLatLng('37.8,-119.5')).toEqual([37.8, -119.5])
    expect(parseLatLng('invalid')).toBeNull()
    expect(parseLatLng('abc,def')).toBeNull()
  })

  it('renders non-edit crag summary with sorted climbs, map link and history', () => {
    const history = [{ id: 'h1' }, { id: 'h2' }] as any[]
    render(<CragSummary area={makeArea()} history={history} />)

    expect(screen.getByTestId('sticky-header')).toHaveAttribute('data-ancestors', 'USA,California,Yosemite Valley')
    expect(screen.getByTestId('sticky-header')).toHaveAttribute('data-path', 'USA/California/Yosemite Valley')
    expect(screen.getByTestId('inplace-areaName')).toHaveAttribute('data-initial', 'Yosemite Valley')
    expect(screen.getByTestId('inplace-areaName')).toHaveAttribute('data-editable', 'false')
    expect(screen.getByLabelText('areaName')).toBeDisabled()
    expect(screen.getByRole('link', { name: /LAT,LNG/ })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/place/37.8,-119.5'
    )
    expect(screen.getByTestId('inplace-description')).toHaveAttribute('data-initial', 'Beautiful valley')
    expect(screen.getByLabelText('description')).toBeDisabled()
    expect(screen.getByTestId('article-last-update')).toHaveAttribute('data-created', '1700000000000')
    expect(screen.getByTestId('page-banner')).toHaveAttribute('data-orgs', '1')
    expect(screen.getByTestId('climb-list-preview')).toHaveAttribute('data-editable', 'false')
    expect(screen.getAllByTestId('form-save-action')[0]).toHaveAttribute('data-edit-mode', 'false')
    expect(screen.queryByTestId('csv-editor')).not.toBeInTheDocument()
    expect(screen.getByTestId('recent-history')).toHaveAttribute('data-count', '2')

    expect(mockedUseUpdateClimbsCmd).toHaveBeenCalledWith({
      parentId: 'area-1',
      accessToken: 'token-123'
    })
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith({
      areaId: 'area-1',
      accessToken: 'token-123'
    })
    expect(mockGetAreaByIdCmd).toHaveBeenCalledWith({ skip: true })
  })

  it('hides map link and history when coordinates are invalid or history empty', () => {
    render(
      <CragSummary
        area={makeArea({
          metadata: { lat: NaN, lng: NaN, leaf: true, isBoulder: false, isDestination: false }
        })}
        history={[]}
      />
    )
    expect(screen.queryByRole('link', { name: /LAT,LNG/ })).not.toBeInTheDocument()
    expect(screen.queryByTestId('recent-history')).not.toBeInTheDocument()
    expect(screen.queryByTestId('mobile-dialog')).not.toBeInTheDocument()
  })

  it('enters edit mode for a climbing crag and shows delete/CSV editor controls', async () => {
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getByTestId('toggle-edit-mode'))

    await waitFor(() => {
      expect(screen.getByTestId('inplace-areaName')).toHaveAttribute('data-editable', 'true')
    })
    expect(screen.getByLabelText('areaName')).toBeEnabled()
    expect(screen.queryByRole('link', { name: /LAT,LNG/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('latlng')).toBeEnabled()
    expect(screen.getByTestId('area-type-select')).toHaveAttribute('data-disabled', 'true')
    expect(screen.getByTestId('delete-area-trigger')).toHaveAttribute('data-disabled', 'true')
    expect(screen.getByTestId('delete-area-trigger')).toHaveAttribute('data-name', 'Yosemite Valley')
    expect(screen.getByTestId('delete-area-trigger')).toHaveAttribute('data-parent-uuid', 'California')
    expect(screen.getByTestId('climb-list-preview')).toHaveAttribute('data-editable', 'true')
    expect(screen.getByTestId('csv-editor')).toBeInTheDocument()
    expect(screen.getByTestId('bulk-tooltip')).toBeInTheDocument()
    expect(screen.getByTestId('bulk-tip-sheet')).toBeInTheDocument()
    const csvEditor = mockNextDynamicProps.find(props => 'gradeHelper' in props)
    expect(csvEditor?.initialClimbs.map((c: any) => c.climbId)).toEqual(['c1', 'c2'])
    expect(screen.queryByTestId('page-banner')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('form-save-action')[0]).toHaveAttribute('data-edit-mode', 'true')
    expect(mockGetAreaByIdCmd).toHaveBeenLastCalledWith({ skip: false })
  })

  it('renders area CRUD for parent area edit mode and handles CRUD changes', async () => {
    const area = makeArea({
      metadata: { lat: 37.8, lng: -119.5, leaf: false, isBoulder: false, isDestination: false },
      climbs: [],
      children: [{ uuid: 'child-1', areaName: 'Child', metadata: { leftRightIndex: 0 } }]
    })
    render(<CragSummary area={area} history={[]} />)
    expect(screen.getByTestId('area-crud')).toHaveAttribute('data-edit-mode', 'false')

    fireEvent.click(screen.getByTestId('toggle-edit-mode'))
    await waitFor(() => expect(screen.getByTestId('area-crud')).toHaveAttribute('data-edit-mode', 'true'))
    expect(screen.getByTestId('area-crud')).toHaveAttribute('data-uuid', 'area-1')
    expect(screen.getByTestId('area-crud')).toHaveAttribute('data-child-count', '1')
    expect(screen.getByTestId('area-crud')).toHaveAttribute('data-edit-mode', 'true')
    expect(screen.getByTestId('delete-area-trigger')).toHaveAttribute('data-disabled', 'true')
    expect(screen.queryByTestId('csv-editor')).not.toBeInTheDocument()
    expect(screen.getByTestId('area-type-select')).toHaveAttribute('data-disabled', 'true')

    fireEvent.click(screen.getByTestId('area-crud-change'))
    expect(mockRefetch).toHaveBeenCalled()
    expect(mockRouterState.replace).toHaveBeenCalledWith('/area/area-1')
  })

  it('warns when submitting with no edits', async () => {
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getAllByTestId('submit-form')[0])
    await waitFor(() => {
      expect(mockedToast.warn).toHaveBeenCalledWith('Nothing to save.  Please make at least 1 edit.')
    })
    expect(mockUpdateAreaCmd).not.toHaveBeenCalled()
    expect(mockUpdateClimbCmd).not.toHaveBeenCalled()
  })

  it('submits dirty area name, description and latlng fields', async () => {
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getByTestId('toggle-edit-mode'))
    await waitFor(() => expect(screen.getByLabelText('latlng')).toBeEnabled())

    fireEvent.change(screen.getByLabelText('areaName'), { target: { value: 'New Valley' } })
    fireEvent.change(screen.getByLabelText('description'), { target: { value: 'New description' } })
    fireEvent.change(screen.getByLabelText('latlng'), { target: { value: '46.5,11.2' } })
    fireEvent.click(screen.getAllByTestId('submit-form')[0])

    await waitFor(() => {
      expect(mockUpdateAreaCmd).toHaveBeenCalledWith({
        areaName: 'New Valley',
        description: 'New description',
        lat: 46.5,
        lng: 11.2
      })
    })
    expect(mockUpdateClimbCmd).not.toHaveBeenCalled()
    expect(mockDeleteClimbsCmd).not.toHaveBeenCalled()
  })

  it('submits dirty climb names', async () => {
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getByTestId('rename-climb'))
    fireEvent.click(screen.getAllByTestId('submit-form')[0])

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [expect.objectContaining({
          id: 'c1',
          name: 'Renamed Climb'
        })]
      })
    })
  })

  it('submits bouldering discipline changes for dirty climbs', async () => {
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getByTestId('toggle-edit-mode'))
    await waitFor(() => expect(screen.getByTestId('area-type-select')).toBeEnabled())
    fireEvent.change(screen.getByTestId('area-type-select'), { target: { value: 'boulder' } })
    fireEvent.click(screen.getByTestId('rename-climb'))
    fireEvent.click(screen.getAllByTestId('submit-form')[0])
    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [expect.objectContaining({
          id: 'c1',
          name: 'Renamed Climb',
          disciplines: { bouldering: true }
        })]
      })
    })
  })

  it('deletes removed climbs and refreshes form cache on reset', async () => {
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getByTestId('delete-climb'))
    fireEvent.click(screen.getAllByTestId('submit-form')[0])
    await waitFor(() => {
      expect(mockDeleteClimbsCmd).toHaveBeenCalledWith(['c1'])
    })

    fireEvent.click(screen.getAllByTestId('reset-form')[0])
    expect(mockUpdateAreaCmd).not.toHaveBeenCalled()
  })

  it('updates cache and child areas when getAreaByIdCmd resolves new area data', async () => {
    const updatedArea = makeArea({
      areaName: 'Updated Valley',
      content: { description: 'Updated description', areaLocation: '' },
      metadata: { lat: 38.1, lng: -120.2, leaf: true, isBoulder: true, isDestination: false },
      climbs: [makeClimb('c9', 'Updated Climb', 0)]
    })
    mockGetAreaByIdCmd.mockImplementation(({ skip }: any) => ({
      data: skip === true ? undefined : { area: updatedArea },
      refetch: mockRefetch
    }))
    render(<CragSummary area={makeArea()} history={[]} />)
    fireEvent.click(screen.getByTestId('toggle-edit-mode'))

    await waitFor(() => {
      expect(screen.getByTestId('inplace-areaName')).toHaveAttribute('data-initial', 'Updated Valley')
    })
    expect(screen.getByTestId('inplace-description')).toHaveAttribute('data-initial', 'Updated description')
    expect(mockGetAreaByIdCmd).toHaveBeenLastCalledWith({ skip: false })
  })
})
