import { act, fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useSession } from 'next-auth/react'
import { AreaCRUD, MouseSensor } from '../AreaCRUD'
import useUpdateAreasCmd from '../../../js/hooks/useUpdateAreasCmd'

const mockDndState: { onDragEnd?: (event: any) => void, onDragStart?: (event: any) => void } = {}

jest.mock('react-map-gl/maplibre', () => ({}))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../assets/icons/network-square-icon.svg', () => ({
  __esModule: true,
  default: () => <svg data-testid='network-square-icon' />
}))
jest.mock('../../EntityIcons', () => ({
  AreaEntityIcon: () => <span data-testid='area-entity-icon' />
}))
jest.mock('../Triggers', () => ({
  AddAreaTrigger: ({ parentName, parentUuid, onSuccess, children }: any) => (
    <div data-testid='add-area-trigger' data-parent={parentName} data-parent-uuid={parentUuid}>
      <button type='button' onClick={onSuccess}>Trigger Add Success</button>
      {children}
    </div>
  ),
  AddAreaTriggerButtonMd: () => <span data-testid='add-area-trigger-md'>New Area</span>,
  AddAreaTriggerButtonSm: () => <span data-testid='add-area-trigger-sm'>+</span>,
  DeleteAreaTrigger: ({ areaName, areaUuid, parentUuid, onSuccess, children }: any) => (
    <button
      type='button'
      data-testid={`delete-trigger-${String(areaUuid)}`}
      data-parent-uuid={parentUuid}
      onClick={onSuccess}
    >
      Delete {areaName} {children}
    </button>
  ),
  DeleteAreaTriggerButtonSm: ({ disabled = false }: any) => (
    <span data-testid='delete-btn-sm'>{String(disabled)}</span>
  )
}))
jest.mock('@dnd-kit/core', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  class LibMouseSensor {
    handle = jest.fn()
  }
  return {
    __esModule: true,
    DndContext: ({ children, onDragEnd, onDragStart }: any) => {
      mockDndState.onDragEnd = onDragEnd
      mockDndState.onDragStart = onDragStart
      return React.createElement('div', { 'data-testid': 'dnd-context' }, children)
    },
    DragOverlay: ({ children }: any) => React.createElement('div', { 'data-testid': 'drag-overlay' }, children),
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
    SortableContext: ({ children }: any) => React.createElement('div', { 'data-testid': 'sortable-context' }, children),
    rectSortingStrategy: jest.fn(),
    sortableKeyboardCoordinates: jest.fn(),
    useSortable: jest.fn(() => ({
      attributes: {},
      listeners: {},
      setNodeRef: jest.fn(),
      transform: null,
      transition: undefined,
      isDragging: false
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
      toString: () => undefined
    }
  }
}))

const mockedUseSession = useSession as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock
let mockUpdateSortCmd: jest.Mock

function makeArea (uuid: string, areaName: string, options: {
  leaf?: boolean
  isBoulder?: boolean
  climbs?: number
  children?: number
  leftRightIndex?: number
} = {}): any {
  const {
    leaf = true,
    isBoulder = false,
    climbs = 0,
    children = 0,
    leftRightIndex = 0
  } = options
  return {
    uuid,
    areaName,
    climbs: Array.from({ length: climbs }, (_, i) => ({ id: `${uuid}-climb-${i}` })),
    children: Array.from({ length: children }, (_, i) => ({ uuid: `${uuid}-child-${i}` })),
    totalClimbs: climbs,
    metadata: { leaf, isBoulder, leftRightIndex }
  }
}

const areas = [
  makeArea('u1', 'Crag One', { climbs: 2, leftRightIndex: 0 }),
  makeArea('u2', 'Boulder Two', { isBoulder: true, leftRightIndex: 1 }),
  makeArea('u3', 'Parent Area', { leaf: false, children: 2, leftRightIndex: 2 })
]

describe('AreaCRUD', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateSortCmd = jest.fn().mockResolvedValue(undefined)
    mockedUseSession.mockReturnValue({ status: 'authenticated', data: { accessToken: 'token-123' } })
    mockedUseUpdateAreasCmd.mockReturnValue({ updateAreasSortingOrderCmd: mockUpdateSortCmd })
    mockDndState.onDragEnd = undefined
    mockDndState.onDragStart = undefined
  })

  it('renders child areas with counts, links and attributes', () => {
    const { container } = render(<AreaCRUD uuid='parent-1' areaName='Yosemite' childAreas={areas} editMode={false} />)

    expect(screen.getByText('Areas')).toBeInTheDocument()
    expect(screen.getByText('Total: 3')).toBeInTheDocument()
    expect(screen.getAllByTestId('sortable-context')).toHaveLength(1)
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThanOrEqual(6)
    expect(screen.getByText('Crag One').closest('a')).toHaveAttribute('href', '/crag/u1')
    expect(screen.getByText('Boulder Two').closest('a')).toHaveAttribute('href', '/crag/u2')
    expect(screen.getByText('Parent Area').closest('a')).toHaveAttribute('href', '/crag/u3')
    expect(container.textContent).toContain('2 climbs • 0 areas')
    expect(container.textContent).toContain('0 climbs • 0 areas')
    expect(container.textContent).toContain('0 climbs • 2 areas')
    expect(screen.getByTestId('network-square-icon')).toBeInTheDocument()
    expect(screen.queryByTestId('delete-btn-sm')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('add-area-trigger')).toHaveLength(1)
    expect(screen.getByTestId('add-area-trigger')).toHaveAttribute('data-parent-uuid', 'parent-1')
  })

  it('renders HTML for zero areas with and without edit mode', () => {
    const { rerender } = render(<AreaCRUD uuid='parent-1' areaName='Empty Area' childAreas={[]} editMode={false} />)

    expect(screen.getByText("This area doesn't have any child areas.")).toBeInTheDocument()
    expect(screen.queryByText(/Total:/)).not.toBeInTheDocument()
    expect(screen.getAllByTestId('add-area-trigger')).toHaveLength(1)

    rerender(<AreaCRUD uuid='parent-1' areaName='Empty Area' childAreas={[]} editMode />)
    expect(screen.getAllByTestId('add-area-trigger')).toHaveLength(2)
  })

  it('shows delete and add controls in edit mode based on editable leaves', () => {
    const onChange = jest.fn()
    render(
      <AreaCRUD
        uuid='parent-1'
        areaName='Yosemite'
        childAreas={areas}
        editMode
        onChange={onChange}
      />
    )

    const disabledFlags = screen.getAllByTestId('delete-btn-sm').map(el => el.textContent)
    expect(disabledFlags).toEqual(['true', 'false', 'true'])

    expect(screen.getAllByTestId('delete-trigger-u1')).toHaveLength(1)
    fireEvent.click(screen.getByTestId('delete-trigger-u1'))
    expect(onChange).toHaveBeenCalled()

    fireEvent.click(screen.getAllByRole('button', { name: 'Trigger Add Success' })[0])
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(screen.getAllByTestId('add-area-trigger')).toHaveLength(2)
    expect(screen.getAllByTestId('add-area-trigger')[1]).toHaveAttribute('data-parent', 'Yosemite')
    expect(screen.getByTestId('add-area-trigger-md')).toBeInTheDocument()
  })

  it('supports drag start/end reordering and overlay rendering', async () => {
    render(<AreaCRUD uuid='parent-1' areaName='Yosemite' childAreas={areas} editMode />)

    expect(mockDndState.onDragStart).toBeInstanceOf(Function)
    expect(mockDndState.onDragEnd).toBeInstanceOf(Function)

    act(() => {
      mockDndState.onDragStart?.({ active: { id: 'u2' } })
    })
    expect(screen.getByTestId('drag-overlay')).toHaveTextContent('Boulder Two')

    await act(async () => {
      mockDndState.onDragEnd?.({ active: { id: 'u1' }, over: { id: 'u3' } })
    })
    expect(screen.getByTestId('drag-overlay')).toBeEmptyDOMElement()
    expect(mockUpdateSortCmd).toHaveBeenCalledWith([
      { areaId: 'u2', leftRightIndex: 0 },
      { areaId: 'u3', leftRightIndex: 1 },
      { areaId: 'u1', leftRightIndex: 2 }
    ])
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith({
      areaId: 'parent-1',
      accessToken: 'token-123'
    })

    mockUpdateSortCmd.mockClear()
    await act(async () => {
      mockDndState.onDragEnd?.({ active: { id: 'u1' }, over: { id: 'u1' } })
    })
    expect(mockUpdateSortCmd).not.toHaveBeenCalled()
  })

  it('updates ordering when child areas prop changes and handles missing session data', () => {
    mockedUseSession.mockReturnValue({ status: 'loading' })
    const { rerender } = render(
      <AreaCRUD uuid='parent-1' areaName='Yosemite' childAreas={areas} editMode={false} />
    )
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith({
      areaId: 'parent-1',
      accessToken: ''
    })

    rerender(
      <AreaCRUD
        uuid='parent-1'
        areaName='Yosemite'
        childAreas={[makeArea('u9', 'Only Area', { leftRightIndex: 0 })]}
        editMode={false}
      />
    )
    expect(screen.getByText('Only Area')).toBeInTheDocument()
    expect(screen.queryByText('Boulder Two')).not.toBeInTheDocument()
    expect(screen.getByText('Total: 1')).toBeInTheDocument()
  })

  it('ignores mouse events within data-no-dnd elements', () => {
    const handler = MouseSensor.activators[0].handler
    const plain = document.createElement('div')
    expect(handler({ nativeEvent: { target: plain } } as any)).toBe(true)

    const noDndParent = document.createElement('div')
    noDndParent.dataset.noDnd = 'true'
    const child = document.createElement('span')
    noDndParent.appendChild(child)
    expect(handler({ nativeEvent: { target: child } } as any)).toBe(false)

    const self = document.createElement('div')
    self.dataset.noDnd = 'true'
    expect(handler({ nativeEvent: { target: self } } as any)).toBe(false)
    expect(handler({ nativeEvent: { target: null } } as any)).toBe(true)
  })
})
