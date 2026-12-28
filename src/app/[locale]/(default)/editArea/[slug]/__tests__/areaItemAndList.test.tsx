import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { AreaIcon, AreaItem, EntityIcon } from '../general/components/AreaItem'
import { AreaList, AreaListForm } from '../general/components/AreaList'

jest.mock('../../../../../../components/edit/Triggers', () => ({
  DeleteAreaTrigger: ({ areaName, areaUuid, parentUuid, returnToParentPageAfterDelete, children }: any) => (
    <div
      data-testid='delete-trigger'
      data-name={areaName}
      data-uuid={areaUuid}
      data-parent-uuid={parentUuid}
      data-return={String(returnToParentPageAfterDelete)}
    >
      {children}
    </div>
  ),
  DeleteAreaTriggerButtonSm: ({ disabled }: any) => (
    <button type='button' data-testid='delete-button' disabled={disabled}>Delete</button>
  )
}))
jest.mock('../../../../../../components/breadcrumbs/AreaCrumbs', () => ({
  AreaCrumbs: ({ pathTokens, ancestors, editMode }: any) => (
    <div data-testid='area-crumbs' data-edit={String(editMode)}>
      {pathTokens.join(' > ')}|{ancestors.join(',')}
    </div>
  )
}))

function makeArea (uuid: string, areaName: string, options: {
  leftRightIndex?: number
  climbs?: any[]
  children?: any[]
  isBoulder?: boolean
} = {}): any {
  const {
    leftRightIndex = 0,
    climbs = [],
    children = [],
    isBoulder = false
  } = options
  return {
    uuid,
    areaName,
    climbs,
    children,
    metadata: { leftRightIndex, isBoulder }
  }
}

const testAreas = [
  makeArea('area-b', 'Beta Wall', { leftRightIndex: 2, climbs: [{}] }),
  makeArea('area-c', 'Gamma Boulder', { leftRightIndex: 3, isBoulder: true }),
  makeArea('area-a', 'Alpha Area', { leftRightIndex: 1, children: [{}] })
]

describe('AreaItem and area list components', () => {
  it('renders entity icons for known and unknown types', () => {
    const { container, rerender } = render(<EntityIcon type='area' />)
    expect(screen.getByText('AREA')).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()

    rerender(<EntityIcon type='crag' withLabel={false} size={16} />)
    expect(screen.queryByText('CRAG')).not.toBeInTheDocument()

    for (const type of ['boulder', 'climb', 'topo'] as const) {
      rerender(<EntityIcon type={type} />)
      expect(screen.getByText(type.toUpperCase())).toBeInTheDocument()
    }

    rerender(<EntityIcon type={'missing' as any} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders area icons based on climbs and boulder metadata', () => {
    const { rerender } = render(<AreaIcon area={makeArea('a1', 'Crag', { climbs: [{}] })} />)
    expect(screen.getByText('CRAG')).toBeInTheDocument()

    rerender(<AreaIcon area={makeArea('a1', 'Boulder', { isBoulder: true })} />)
    expect(screen.getByText('BOULDER')).toBeInTheDocument()

    rerender(<AreaIcon area={makeArea('a1', 'Area')} />)
    expect(screen.getByText('AREA')).toBeInTheDocument()
  })

  it('renders non-edit AreaItem links and icon', () => {
    const area = makeArea('area-a', 'Alpha Area', { climbs: [{}] })
    const { container } = render(
      <AreaItem area={area} parentUuid='parent-1' index={3} editMode={false} />
    )

    expect(screen.getByText('3')).toHaveClass('area-entity-box')
    expect(screen.getByText('Alpha Area')).toBeInTheDocument()
    expect(container.querySelector('a')).toHaveAttribute('href', '/area/area-a/alpha-area')
    expect(screen.getByText('CRAG')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('renders edit mode actions with delete disabled state', () => {
    const { rerender, container } = render(
      <AreaItem
        area={makeArea('area-a', 'Alpha Area', { climbs: [{}] })}
        parentUuid='parent-1'
        index={1}
        editMode
      />
    )

    expect(container.querySelector('a')).toHaveAttribute('href', '/editArea/area-a/general')
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/editArea/area-a/general')
    const viewLink = screen.getByRole('link', { name: 'View' })
    expect(viewLink).toHaveAttribute('href', '/area/area-a')
    expect(viewLink).toHaveAttribute('target', '_new')
    expect(screen.getByTestId('delete-trigger')).toHaveAttribute('data-name', 'Alpha Area')
    expect(screen.getByTestId('delete-trigger')).toHaveAttribute('data-uuid', 'area-a')
    expect(screen.getByTestId('delete-trigger')).toHaveAttribute('data-parent-uuid', 'parent-1')
    expect(screen.getByTestId('delete-trigger')).toHaveAttribute('data-return', 'false')
    expect(screen.getByTestId('delete-button')).toBeDisabled()

    rerender(
      <AreaItem
        area={makeArea('area-a', 'Empty Leaf')}
        parentUuid='parent-1'
        index={1}
        editMode
      />
    )
    expect(screen.getByTestId('delete-button')).toBeEnabled()
  })

  it('sorts areas by left-right index in AreaList', () => {
    const { container } = render(
      <AreaList areas={testAreas} parentUuid='parent-1' editMode={false} />
    )

    const links = Array.from(container.querySelectorAll('a')).map(a => a.getAttribute('href'))
    expect(links).toEqual([
      '/area/area-a/alpha-area',
      '/area/area-b/beta-wall',
      '/area/area-c/gamma-boulder'
    ])
    const indexes = Array.from(container.querySelectorAll('.area-entity-box')).map(el => el.textContent)
    expect(indexes).toEqual(['1', '2', '3'])
    expect(container.querySelector('[data-testid="delete-trigger"]')).toBeNull()
  })

  it('renders AreaListForm with crumbs and editable child area actions', () => {
    render(
      <AreaListForm
        areaName='Yosemite'
        uuid='parent-1'
        pathTokens={['USA', 'California']}
        ancestors={['ancestor-1']}
        areas={testAreas}
      />
    )

    expect(screen.getByText('Child areas')).toBeInTheDocument()
    expect(screen.getByText('Total:')).toHaveTextContent('Total: 3')
    expect(screen.getByTestId('area-crumbs')).toHaveTextContent('USA > California|ancestor-1')
    expect(screen.getByTestId('area-crumbs')).toHaveAttribute('data-edit', 'true')
    expect(screen.getAllByTestId('delete-trigger')).toHaveLength(3)
    expect(screen.getAllByTestId('delete-trigger')[1]).toHaveAttribute('data-parent-uuid', 'parent-1')
    expect(screen.getByRole('link', { name: /Alpha Area/ })).toHaveAttribute('href', '/editArea/area-a/general')
  })
})
