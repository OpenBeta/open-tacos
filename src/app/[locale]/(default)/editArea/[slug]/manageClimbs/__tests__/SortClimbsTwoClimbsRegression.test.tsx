import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { SortClimbsForm } from '../components/sorting/SortClimbsForm'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({
    status: 'authenticated',
    data: { accessToken: 'token' }
  }))
}))
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ refresh: jest.fn() }))
}))
jest.mock('../../../../../../../js/hooks/useUpdateClimbsCmd', () => ({
  __esModule: true,
  default: jest.fn(() => ({ updateClimbCmd: jest.fn() }))
}))
jest.mock('../../../../../../../js/graphql/Client', () => ({}))
jest.mock('@dnd-kit/core', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    DndContext: ({ children }: any) => React.createElement('div', null, children),
    closestCenter: jest.fn(),
    KeyboardSensor: jest.fn(),
    MouseSensor: jest.fn(),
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
    arrayMove: jest.fn(),
    useSortable: jest.fn(() => ({
      attributes: {},
      listeners: {},
      setNodeRef: jest.fn(),
      transform: null,
      transition: undefined,
      isDragging: false
    }))
  }
})
jest.mock('@dnd-kit/utilities', () => ({
  CSS: { Transform: { toString: () => undefined } }
}))

describe('SortClimbsForm exactly two climbs regression (#1521)', () => {
  const climbs = [
    {
      id: 'c1',
      name: 'First Route',
      type: { sport: true },
      grades: {},
      metadata: { leftRightIndex: 0 }
    },
    {
      id: 'c2',
      name: 'Second Route',
      type: { trad: true },
      grades: {},
      metadata: { leftRightIndex: 1 }
    }
  ] as any[]

  it('renders the sortable table when exactly 2 climbs exist', () => {
    render(
      <SortClimbsForm
        parentAreaId='area-1'
        climbs={climbs}
        gradeContext={'US' as any}
        canSortClimbs
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Sort climbs' }))
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getAllByText(/First Route|Second Route/)).toHaveLength(2)
    expect(screen.queryByText('Please create at least 2 climbs.')).not.toBeInTheDocument()
  })
})
