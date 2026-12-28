import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useSession } from 'next-auth/react'
import { GradeScales } from '@openbeta/sandbag'
import { useRouter } from 'next/navigation'
import { SortClimbsForm } from '../components/sorting/SortClimbsForm'
import { SortableClimbItem } from '../components/sorting/SortableClimbItem'
import { SortAreasForm } from '../../manageAreas/components/sorting/SortAreasForm'
import useUpdateClimbsCmd from '../../../../../../../js/hooks/useUpdateClimbsCmd'
import useUpdateAreasCmd from '../../../../../../../js/hooks/useUpdateAreasCmd'

const mockSortDnd: {
  onDragEnd?: (event: any) => void
  isDragging?: boolean
  transform?: any
} = {}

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
jest.mock('../../../../../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../../../../../js/graphql/Client', () => ({}))
jest.mock('../../../../components/AreaAndClimb/SingleEntryForm', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    SingleEntryForm: ({ title, children, submitHandler }: any) => {
      const handleSubmit = async (): Promise<void> => {
        await submitHandler({})
      }
      return React.createElement(
        'div',
        { 'data-testid': 'entry-form' },
        React.createElement('h4', null, title),
        React.createElement(
          'button',
          { type: 'button', 'data-testid': 'submit-sort', onClick: handleSubmit },
          'Submit Sort'
        ),
        children
      )
    }
  }
})
jest.mock('@dnd-kit/core', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  class LibMouseSensor {
    handle = jest.fn()
  }
  return {
    __esModule: true,
    DndContext: ({ children, onDragEnd }: any) => {
      mockSortDnd.onDragEnd = onDragEnd
      return React.createElement('div', { 'data-testid': 'dnd-context' }, children)
    },
    closestCenter: jest.fn(),
    KeyboardSensor: jest.fn(),
    MouseSensor: LibMouseSensor,
    useSensor: jest.fn(),
    useSensors: jest.fn(() => [])
  }
})
jest.mock('@dnd-kit/sortable', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    SortableContext: ({ children }: any) => React.createElement('div', null, children),
    rectSortingStrategy: jest.fn(),
    sortableKeyboardCoordinates: jest.fn(),
    useSortable: jest.fn(({ id }: any) => ({
      attributes: { 'data-sortable-id': id },
      listeners: { 'data-listener': 'true' },
      setNodeRef: jest.fn(),
      transform: mockSortDnd.transform ?? null,
      transition: 'transform 100ms',
      isDragging: mockSortDnd.isDragging ?? false
    })),
    arrayMove: <T,>(list: T[], oldIndex: number, newIndex: number): T[] => {
      const next = [...list]
      const [item] = next.splice(oldIndex, 1)
      next.splice(newIndex, 0, item)
      return next
    }
  }
})
jest.mock('@dnd-kit/utilities', () => ({
  CSS: {
    Transform: {
      toString: jest.fn(() => 'translate(1px, 2px)')
    }
  }
}))

const mockedUseSession = useSession as jest.Mock
const mockedUseRouter = useRouter as jest.Mock
const mockedUseUpdateClimbsCmd = useUpdateClimbsCmd as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock
let mockUpdateClimbCmd: jest.Mock
let mockUpdateAreasSortCmd: jest.Mock
const mockRefresh = jest.fn()

function makeClimb (id: string, name: string, leftRightIndex: number): any {
  return {
    id,
    name,
    type: { sport: true },
    grades: { [GradeScales.YDS]: '5.10a' },
    metadata: { leftRightIndex }
  }
}

function makeArea (uuid: string, areaName: string, leftRightIndex: number): any {
  return {
    uuid,
    areaName,
    metadata: { leftRightIndex }
  }
}

const climbs = [
  makeClimb('c3', 'Right', 2),
  makeClimb('c1', 'Left', 0),
  makeClimb('c2', 'Middle', 1)
]

const areas = [
  makeArea('a3', 'Right Area', 2),
  makeArea('a1', 'Left Area', 0),
  makeArea('a2', 'Middle Area', 1)
]

function rowNames (container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('tbody tr')).map(row => row.textContent ?? '')
}

describe('climb and area sorting forms', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSortDnd.onDragEnd = undefined
    mockSortDnd.isDragging = false
    mockSortDnd.transform = null
    mockUpdateClimbCmd = jest.fn().mockResolvedValue(undefined)
    mockUpdateAreasSortCmd = jest.fn().mockResolvedValue(undefined)
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedUseRouter.mockReturnValue({ refresh: mockRefresh })
    mockedUseUpdateClimbsCmd.mockReturnValue({ updateClimbCmd: mockUpdateClimbCmd })
    mockedUseUpdateAreasCmd.mockReturnValue({ updateAreasSortingOrderCmd: mockUpdateAreasSortCmd })
  })

  it('renders, reorders, resets and submits climb sorting', async () => {
    const { container } = render(
      <SortClimbsForm
        parentAreaId='area-1'
        climbs={climbs}
        gradeContext={'US' as any}
        canSortClimbs
      />
    )

    expect(screen.getByRole('heading', { name: 'Sort climbs' })).toBeInTheDocument()
    const toggle = screen.getByRole('button', { name: 'Sort climbs' })
    expect(toggle).toBeEnabled()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    fireEvent.click(toggle)
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(rowNames(container).map(text => text.match(/Left|Middle|Right/)?.[0])).toEqual([
      'Left',
      'Middle',
      'Right'
    ])
    expect(screen.getAllByText(/5\.10a/).length).toBeGreaterThan(0)
    expect(container.textContent).toContain('S')

    await act(async () => {
      mockSortDnd.onDragEnd?.({ active: { id: 'c1' }, over: { id: 'c3' } })
    })
    expect(rowNames(container).map(text => text.match(/Left|Middle|Right/)?.[0])).toEqual([
      'Middle',
      'Right',
      'Left'
    ])

    await act(async () => {
      mockSortDnd.onDragEnd?.({ active: { id: null }, over: { id: 'c3' } })
      mockSortDnd.onDragEnd?.({ active: { id: 'c1' }, over: null })
      mockSortDnd.onDragEnd?.({ active: { id: 'c1' }, over: { id: 'c1' } })
    })
    expect(rowNames(container).map(text => text.match(/Left|Middle|Right/)?.[0])).toEqual([
      'Middle',
      'Right',
      'Left'
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(rowNames(container).map(text => text.match(/Left|Middle|Right/)?.[0])).toEqual([
      'Left',
      'Middle',
      'Right'
    ])

    await act(async () => {
      mockSortDnd.onDragEnd?.({ active: { id: 'c1' }, over: { id: 'c3' } })
    })
    fireEvent.click(screen.getByTestId('submit-sort'))
    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [
          { id: 'c2', leftRightIndex: 0 },
          { id: 'c3', leftRightIndex: 1 },
          { id: 'c1', leftRightIndex: 2 }
        ]
      })
    })
    expect(mockRefresh).toHaveBeenCalled()
    expect(mockedUseUpdateClimbsCmd).toHaveBeenCalledWith({
      parentId: 'area-1',
      accessToken: 'token-123'
    })
  })

  it('shows climb sorting unavailable and short-list states', () => {
    const { rerender } = render(
      <SortClimbsForm
        parentAreaId='area-1'
        climbs={climbs}
        gradeContext={'US' as any}
        canSortClimbs={false}
      />
    )
    expect(screen.getByRole('button', { name: 'Sort climbs' })).toBeDisabled()
    expect(screen.getByText('Operation not available.')).toBeInTheDocument()

    rerender(
      <SortClimbsForm
        parentAreaId='area-1'
        climbs={[climbs[0]]}
        gradeContext={'US' as any}
        canSortClimbs
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Sort climbs' }))
    expect(screen.getByText('Please create at least 2 climbs.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('renders SortableClimbItem dragging and idle states', () => {
    const { rerender } = render(
      <table><tbody><SortableClimbItem id='c1' className='custom'><td>Cell</td></SortableClimbItem></tbody></table>
    )
    const row = screen.getByRole('row')
    expect(row).toHaveClass('custom', 'drop-shadow', 'hover:bg-base-200')
    expect(row).toHaveAttribute('data-sortable-id', 'c1')
    expect(row).toHaveAttribute('data-listener', 'true')
    expect(row).toHaveStyle({ transform: 'translate(1px, 2px)', transition: 'transform 100ms' })

    mockSortDnd.isDragging = true
    mockSortDnd.transform = { x: 1, y: 2 }
    rerender(
      <table><tbody><SortableClimbItem id='c1' className='custom'><td>Cell</td></SortableClimbItem></tbody></table>
    )
    expect(screen.getByRole('row')).toHaveClass('text-neutral-content', 'bg-neutral', 'cursor-move')
  })

  it('renders, reorders, resets and submits area sorting', async () => {
    const { container } = render(
      <SortAreasForm parentAreaId='area-1' areas={areas} canEdit />
    )

    const toggle = screen.getByRole('button', { name: 'Sort areas' })
    expect(toggle).toBeEnabled()
    fireEvent.click(toggle)
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(rowNames(container)).toEqual([
      expect.stringContaining('Left Area'),
      expect.stringContaining('Middle Area'),
      expect.stringContaining('Right Area')
    ])

    await act(async () => {
      mockSortDnd.onDragEnd?.({ active: { id: 'a1' }, over: { id: 'a3' } })
    })
    expect(rowNames(container)).toEqual([
      expect.stringContaining('Middle Area'),
      expect.stringContaining('Right Area'),
      expect.stringContaining('Left Area')
    ])

    await act(async () => {
      mockSortDnd.onDragEnd?.({ active: { id: null }, over: { id: 'a3' } })
      mockSortDnd.onDragEnd?.({ active: { id: 'a1' }, over: null })
      mockSortDnd.onDragEnd?.({ active: { id: 'a1' }, over: { id: 'a1' } })
    })

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(rowNames(container)[0]).toContain('Left Area')

    await act(async () => {
      mockSortDnd.onDragEnd?.({ active: { id: 'a1' }, over: { id: 'a3' } })
    })
    fireEvent.click(screen.getByTestId('submit-sort'))
    await waitFor(() => {
      expect(mockUpdateAreasSortCmd).toHaveBeenCalledWith([
        { areaId: 'a2', leftRightIndex: 0 },
        { areaId: 'a3', leftRightIndex: 1 },
        { areaId: 'a1', leftRightIndex: 2 }
      ])
    })
    expect(mockRefresh).toHaveBeenCalled()
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith({
      areaId: 'area-1',
      accessToken: 'token-123'
    })
  })

  it('disables area sorting when not editable', () => {
    render(<SortAreasForm parentAreaId='area-1' areas={areas} canEdit={false} />)
    expect(screen.getByRole('button', { name: 'Sort areas' })).toBeDisabled()
    expect(screen.getByText(/Operation not available/)).toBeInTheDocument()
  })
})
