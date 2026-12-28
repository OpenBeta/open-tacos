import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { AreaDrawerContent, AreaHoverCardContent } from '../AreaContent'
import { CragDrawerContent, CragHoverCardContent } from '../CragContent'
import { BaseDrawerContent, Drawer } from '../Drawer'
import { HoverCard } from '../HoverCard'

let mockPathname = '/area/area-1/yosemite'

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname
}))

jest.mock('../../../../app/[locale]/(default)/editArea/[slug]/general/components/AreaItem', () => ({
  EntityIcon: ({ type }: { type: string }) => <span data-testid={`icon-${type}`}>{type}</span>
}))

jest.mock('../../CardGallery', () => ({
  MiniCarousel: ({ mediaList }: { mediaList: any[] }) => (
    <div data-testid='mini-carousel'>media:{mediaList.length}</div>
  )
}))

jest.mock('../../../../app/[locale]/(default)/components/SharePageURLButton', () => ({
  SharePageURLButton: ({ path, name }: { path: string, name: string }) => (
    <button data-testid='share-button' data-path={path} data-name={name}>Copy Link</button>
  )
}))

const cragProps: any = {
  id: 'crag-1',
  areaName: 'Half Dome',
  ancestors: ['USA'],
  pathTokens: ['USA', 'Yosemite'],
  content: { description: 'Famous rock formation' },
  climbs: [
    { id: 'climb-1', name: 'Regular Northwest Face', type: { trad: true } },
    { id: 'climb-2', name: 'Snake Dike', type: { trad: true } }
  ],
  media: [{ mediaUrl: '/a.jpg' }, { mediaUrl: '/b.jpg' }],
  totalClimbs: 2
}

const areaProps: any = {
  id: 'area-1',
  areaName: 'Yosemite Valley',
  ancestors: ['USA'],
  pathTokens: ['USA', 'California'],
  content: { description: 'Valley' },
  subareas: [
    { id: 'area-2', areaName: 'El Capitan', totalClimbs: 50, aggregate: {} },
    { id: 'area-3', areaName: 'Half Dome', totalClimbs: 1234, aggregate: {} }
  ],
  media: [{ mediaUrl: '/c.jpg' }],
  totalClimbs: 1300,
  aggregate: {}
}

describe('map TileHandlers', () => {
  beforeEach(() => {
    mockPathname = '/area/area-1/yosemite'
  })

  it('renders crag drawer content with description, climbs, links and carousel', () => {
    render(<CragDrawerContent {...cragProps} />)

    expect(screen.getByRole('link', { name: 'Half Dome' })).toHaveAttribute('href', '/area/crag-1/half-dome')
    expect(screen.getByRole('link', { name: 'Edit area' })).toHaveAttribute('href', '/editArea/crag-1/general')
    expect(screen.getByTestId('mini-carousel')).toHaveTextContent('media:2')
    expect(screen.getByText('Famous rock formation')).toBeInTheDocument()
    expect(screen.getByText(/2 climbs/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Regular Northwest Face' })).toHaveAttribute('href', '/climb/climb-1')
    expect(screen.getByRole('link', { name: 'Snake Dike' })).toHaveAttribute('href', '/climb/climb-2')
    expect(screen.queryByTestId('share-button')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('icon-crag')).toHaveLength(1)
    expect(screen.getAllByTestId('icon-climb').length).toBeGreaterThanOrEqual(1)
  })

  it('renders empty crag description fallback and share button on maps page', () => {
    mockPathname = '/maps'
    const { rerender } = render(<CragDrawerContent {...cragProps} content={{ description: '   ' }} />)
    expect(screen.getByText('No description available.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '[Add]' })).toHaveAttribute('href', '/editArea/crag-1/general')
    expect(screen.queryByTestId('share-button')).not.toBeInTheDocument()

    rerender(<CragDrawerContent {...cragProps} content={{ description: undefined as any }} />)
    expect(screen.getByText('No description available.')).toBeInTheDocument()

    mockPathname = '/maps'
    window.history.replaceState({}, '', '/maps?areaId=area-1')
    rerender(<CragDrawerContent {...cragProps} />)
    expect(screen.getByTestId('share-button')).toBeInTheDocument()
    window.history.replaceState({}, '', '/')
  })

  it('renders area drawer content with numbered subareas', () => {
    render(<AreaDrawerContent {...areaProps} />)

    expect(screen.getByRole('link', { name: 'Yosemite Valley' })).toHaveAttribute('href', '/area/area-1/yosemite-valley')
    expect(screen.getByRole('link', { name: 'Edit area' })).toHaveAttribute('href', '/editArea/area-1/general')
    expect(screen.getByText('Sub-areas').parentElement).toHaveTextContent('2 Sub-areas')
    expect(screen.getByText(/1,300 climbs/)).toBeInTheDocument()
    expect(screen.getByText('1.')).toBeInTheDocument()
    expect(screen.getByText('El Capitan')).toBeInTheDocument()
    expect(screen.getByText('2.')).toBeInTheDocument()
    const subareaLink = screen.getByRole('link', { name: /Half Dome/ })
    expect(subareaLink).toHaveAttribute('href', '/area/area-3/half-dome')
    expect(subareaLink).toHaveTextContent('1234')
  })

  it('renders hover card contents and stops link propagation', () => {
    const stopPropagation = jest.fn()
    render(<CragHoverCardContent {...cragProps} />)
    const cragLink = screen.getByRole('link', { name: 'Half Dome' })
    fireEvent.click(cragLink, { stopPropagation })
    expect(cragLink).toHaveAttribute('href', '/area/crag-1/half-dome')
    expect(screen.getByText(/2 climbs/)).toBeInTheDocument()

    const parentClick = jest.fn()
    const { rerender } = render(<div onClick={parentClick}><AreaHoverCardContent {...areaProps} /></div>)
    const areaLink = screen.getByRole('link', { name: 'Yosemite Valley' })
    fireEvent.click(areaLink)
    expect(areaLink).toHaveAttribute('href', '/area/area-1/yosemite-valley')
    expect(parentClick).not.toHaveBeenCalled()
    expect(screen.getByText('Sub-areas').parentElement).toHaveTextContent('2 Sub-areas')

    rerender(<div onClick={parentClick}><AreaHoverCardContent {...areaProps} totalClimbs={5} /></div>)
    expect(screen.getByText(/5 climbs/)).toBeInTheDocument()
  })

  it('renders BaseDrawerContent with optional share section', () => {
    const { rerender } = render(
      <BaseDrawerContent
        media={<div>media</div>}
        heading={<span>heading</span>}
        subheading={<span>subheading</span>}
        cta={<button type='button'>cta</button>}
        share={<button type='button'>share</button>}
      >
        <p>body</p>
      </BaseDrawerContent>
    )
    expect(screen.getByText('media')).toBeInTheDocument()
    expect(screen.getByText('heading')).toBeInTheDocument()
    expect(screen.getByText('subheading')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'cta' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'share' })).toBeInTheDocument()
    expect(screen.getByText('body')).toBeInTheDocument()

    rerender(
      <BaseDrawerContent
        media={<div>media</div>}
        heading={<span>heading</span>}
        subheading={<span>subheading</span>}
        cta={<button type='button'>cta</button>}
      >
        <p>body</p>
      </BaseDrawerContent>
    )
    expect(screen.queryByRole('button', { name: 'share' })).not.toBeInTheDocument()
  })

  it('renders Drawer for crag, area and null features', () => {
    const { container, rerender } = render(<Drawer feature={null} />)
    expect(container).toBeEmptyDOMElement()

    const cragFeature: any = {
      type: 'crag-markers',
      point: { x: 0, y: 0 },
      geometry: { type: 'Point', coordinates: [0, 0] },
      data: cragProps,
      mapInstance: {}
    }
    rerender(<Drawer feature={cragFeature} />)
    expect(screen.getByRole('link', { name: 'Half Dome' })).toBeInTheDocument()

    rerender(<Drawer feature={{ ...cragFeature, type: 'crag-name-labels', data: cragProps }} />)
    expect(screen.getByRole('link', { name: 'Half Dome' })).toBeInTheDocument()

    rerender(<Drawer feature={{ ...cragFeature, type: 'area-boundaries', data: areaProps }} />)
    expect(screen.getByRole('link', { name: 'Yosemite Valley' })).toBeInTheDocument()

    rerender(<Drawer feature={{ ...cragFeature, type: 'unknown' as any }} />)
    expect(screen.queryByRole('link', { name: 'Half Dome' })).not.toBeInTheDocument()
  })

  it('renders HoverCard for crag and area features and handles click', () => {
    const onClick = jest.fn()
    const project = jest.fn(() => ({ x: 42, y: 84 }))
    const cragFeature: any = {
      type: 'crag-markers',
      point: { x: 1, y: 1 },
      geometry: { type: 'Point', coordinates: [-119.5, 37.8] },
      data: cragProps,
      mapInstance: { project },
      onClick
    }
    const { rerender } = render(<HoverCard {...cragFeature} />)
    expect(project).toHaveBeenCalledWith([-119.5, 37.8])
    const cragLink = screen.getByRole('link', { name: 'Half Dome' })
    expect(cragLink).toBeInTheDocument()

    fireEvent.click(cragLink.closest('.cursor-pointer') as Element)
    expect(onClick).toHaveBeenCalledWith(expect.objectContaining({ type: 'crag-markers' }))

    const areaFeature: any = {
      ...cragFeature,
      type: 'area-boundaries',
      point: { x: 5, y: 6 },
      geometry: { type: 'Polygon', coordinates: [] },
      data: areaProps
    }
    rerender(<HoverCard {...areaFeature} />)
    expect(screen.getByRole('link', { name: 'Yosemite Valley' })).toBeInTheDocument()

    rerender(<HoverCard {...areaFeature} type={'unknown' as any} />)
    expect(screen.queryByRole('link', { name: 'Yosemite Valley' })).not.toBeInTheDocument()
  })
})
