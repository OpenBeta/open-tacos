import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import RecentChangeHistory, { ChangesetCard } from '../RecentChangeHistory'
import { DocumentTypeName } from '../../../js/types'

const baseChange = {
  changeId: 'change-1',
  dbOp: 'update',
  fullDocument: {},
  updateDescription: { updatedFields: [] as string[] }
}

function areaDoc (overrides: any = {}): any {
  return {
    __typename: DocumentTypeName.Area,
    uuid: 'area-1',
    areaName: 'Yosemite Valley',
    content: { description: 'Valley', areaLocation: 'California' },
    areaContent: { description: 'Valley' },
    metadata: { lat: 37.8, lng: -119.5 },
    children: [],
    climbs: [],
    totalClimbs: 12,
    length: 5,
    ...overrides
  }
}

function climbDoc (overrides: any = {}): any {
  return {
    __typename: DocumentTypeName.Climb,
    id: 'climb-1',
    name: 'Regular Northwest Face',
    ...overrides
  }
}

function organizationDoc (overrides: any = {}): any {
  return {
    __typename: DocumentTypeName.Organization,
    displayName: 'Yosemite Climbing Association',
    ...overrides
  }
}

function makeChangeset (overrides: any = {}): any {
  return {
    id: 'changeset-1',
    createdAt: Date.now() - 60000,
    editedByUser: 'alice',
    operation: 'updateArea',
    changes: [],
    ...overrides
  }
}

describe('RecentChangeHistory', () => {
  it('renders an empty history list', () => {
    const { container } = render(<RecentChangeHistory history={[]} />)
    expect(container.querySelectorAll('.card')).toHaveLength(0)
  })

  it('renders area, climb and organization changes with links and updated fields', () => {
    const changes = [
      {
        ...baseChange,
        changeId: 'area-update',
        dbOp: 'update',
        fullDocument: areaDoc(),
        updateDescription: {
          updatedFields: [
            'areaName',
            'content.description',
            'metadata.missing',
            'nonexistent',
            'length',
            'updatedAt',
            'children',
            'polygon'
          ]
        }
      },
      {
        ...baseChange,
        changeId: 'climb-update',
        dbOp: 'update',
        fullDocument: climbDoc(),
        updateDescription: { updatedFields: ['name'] }
      },
      {
        ...baseChange,
        changeId: 'org-update',
        dbOp: 'update',
        fullDocument: organizationDoc(),
        updateDescription: { updatedFields: ['displayName'] }
      }
    ]
    render(<RecentChangeHistory history={[makeChangeset({ changes })]} />)

    expect(screen.getByText('edited an area')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /alice/ })).toHaveAttribute('href', '/u/alice')
    expect(screen.getByText('Area')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Yosemite Valley' })).toHaveAttribute('href', '/area/area-1/yosemite-valley')
    expect(screen.getByText(/areaName -> "Yosemite Valley"/)).toBeInTheDocument()
    expect(screen.getByText(/description -> "Valley"/)).toBeInTheDocument()
    expect(screen.getByText('missing')).toBeInTheDocument()
    expect(screen.getByText(/length -> 5m/)).toBeInTheDocument()
    expect(screen.queryByText(/updatedAt/)).not.toBeInTheDocument()
    expect(screen.queryByText(/children/)).not.toBeInTheDocument()

    expect(screen.getByText('Climb')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Regular Northwest Face' })).toHaveAttribute(
      'href',
      '/climb/climb-1/regular-northwest-face'
    )
    expect(screen.getByText(/name -> "Regular Northwest Face"/)).toBeInTheDocument()

    expect(screen.getByText('Organization')).toBeInTheDocument()
    expect(screen.getByText('Yosemite Climbing Association')).toBeInTheDocument()
    expect(screen.getByText(/displayName -> "Yosemite Climbing Association"/)).toBeInTheDocument()
  })

  it('renders delete operations without links and missing updated fields', () => {
    const changes = [
      {
        ...baseChange,
        changeId: 'area-delete',
        dbOp: 'delete',
        fullDocument: areaDoc(),
        updateDescription: {}
      },
      {
        ...baseChange,
        changeId: 'climb-delete',
        dbOp: 'delete',
        fullDocument: climbDoc(),
        updateDescription: { updatedFields: undefined }
      },
      {
        ...baseChange,
        changeId: 'org-delete',
        dbOp: 'delete',
        fullDocument: organizationDoc(),
        updateDescription: undefined
      }
    ]
    render(
      <RecentChangeHistory
        history={[makeChangeset({ operation: 'deleteArea', changes })]}
      />
    )

    expect(screen.getByText('deleted an area')).toBeInTheDocument()
    expect(screen.getByText('Yosemite Valley')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Yosemite Valley' })).not.toBeInTheDocument()
    expect(screen.getByText('Regular Northwest Face')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Regular Northwest Face' })).not.toBeInTheDocument()
    expect(screen.getByText('Organization')).toBeInTheDocument()
  })

  it('handles inserts, unknown operations and missing user info', () => {
    const changes = [
      {
        ...baseChange,
        changeId: 'climb-insert',
        dbOp: 'insert',
        fullDocument: climbDoc({ name: 'New Route' }),
        updateDescription: { updatedFields: [] }
      },
      {
        ...baseChange,
        changeId: 'org-insert',
        dbOp: 'insert',
        fullDocument: organizationDoc(),
        updateDescription: { updatedFields: ['displayName'] }
      }
    ]
    render(
      <ChangesetCard
        changeset={makeChangeset({
          operation: 'mystery-operation',
          editedByUser: undefined,
          changes
        })}
      />
    )

    expect(screen.getByText('unknown')).toBeInTheDocument()
    expect(screen.getByText('Unknown')).toBeInTheDocument()
    expect(screen.getByText('U')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New Route' })).toHaveAttribute(
      'href',
      '/climb/climb-1/new-route'
    )
  })

  it('renders add area and order area operations', () => {
    const history = [
      makeChangeset({
        id: 'cs-add',
        operation: 'addArea',
        changes: [{
          ...baseChange,
          dbOp: 'insert',
          fullDocument: areaDoc({ areaName: 'New Area' }),
          updateDescription: { updatedFields: [] }
        }]
      }),
      makeChangeset({
        id: 'cs-add-climb',
        operation: 'addClimb',
        changes: [{
          ...baseChange,
          dbOp: 'insert',
          fullDocument: climbDoc({ name: 'Brand New Route' }),
          updateDescription: { updatedFields: [] }
        }]
      }),
      makeChangeset({
        id: 'cs-order',
        operation: 'orderArea',
        changes: [{
          ...baseChange,
          dbOp: 'update',
          fullDocument: climbDoc(),
          updateDescription: { updatedFields: [] }
        }]
      })
    ]
    render(<RecentChangeHistory history={history} />)
    expect(screen.getByText('added an area')).toBeInTheDocument()
    expect(screen.getByText('added a climb')).toBeInTheDocument()
    expect(screen.getByText('ordered child areas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New Area' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Brand New Route' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Regular Northwest Face' })).toBeInTheDocument()
  })
})
