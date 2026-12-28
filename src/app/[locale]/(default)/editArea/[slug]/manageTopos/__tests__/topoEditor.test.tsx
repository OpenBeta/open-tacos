import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { TopoEditor } from '../components/TopoEditor'
import { TopoClimbListSection } from '../components/TopoClimbListSection'
import EditToposPage, { generateMetadata, dynamic as topoDynamic, fetchCache } from '../page'
import { getPageDataForEdit } from '../../general/page'
import { notFound } from 'next/navigation'
import {
  ANCHOR,
  ARROW,
  BELAY,
  highlightRoute,
  removeLastPoint,
  resetRouteTopo,
  scaleTopo,
  setActiveRoute,
  setTerminationStyle,
  toggleDrawing,
  unHighlightRoute
} from '../../../../components/Topo/paperFunctions'

let mockTopoProps: any

jest.mock('next/navigation', () => ({
  notFound: jest.fn()
}))
jest.mock('../../general/page', () => ({
  getPageDataForEdit: jest.fn()
}))
jest.mock('../../../../components/Topo/Topo', () => ({
  Topo: (props: any) => {
    mockTopoProps = props
    return <div data-testid='topo-canvas'>{String(props.image?.src ?? '')}</div>
  }
}))
jest.mock('../../../../components/Topo/paperFunctions', () => ({
  ANCHOR: 'anchor',
  ARROW: 'arrow',
  BELAY: 'belay',
  highlightRoute: jest.fn(),
  removeLastPoint: jest.fn(),
  resetRouteTopo: jest.fn(),
  scaleTopo: jest.fn(),
  setActiveRoute: jest.fn(),
  setTerminationStyle: jest.fn(),
  toggleDrawing: jest.fn(),
  unHighlightRoute: jest.fn()
}))
jest.mock('@radix-ui/react-slider', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    Root: ({ children, onValueChange, disabled }: any) =>
      React.createElement(
        'div',
        { 'data-testid': 'scale-slider', 'data-disabled': String(disabled) },
        React.createElement(
          'button',
          { type: 'button', onClick: () => onValueChange([1.5]) },
          'Change Scale'
        ),
        children
      ),
    Track: ({ children }: any) => React.createElement('div', null, children),
    Range: () => React.createElement('div'),
    Thumb: () => React.createElement('div')
  }
})

const mockedGetPageDataForEdit = getPageDataForEdit as jest.Mock
const mockedNotFound = notFound as unknown as jest.Mock
const mockedSetActiveRoute = setActiveRoute as jest.Mock

const area = {
  uuid: 'area-1',
  areaName: 'Yosemite Valley',
  metadata: { leaf: true },
  climbs: [
    { id: 'c3', name: 'Right', metadata: { leftRightIndex: 3 } },
    { id: 'c1', name: 'Left', metadata: { leftRightIndex: 1 } },
    { id: 'c2', name: 'Middle', metadata: { leftRightIndex: 2 } }
  ]
} as any

describe('TopoClimbListSection', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders sorted climb rows, active state, click and hover handlers', () => {
    const onClick = jest.fn()
    const activeRoute = { id: 'c2', routeNumber: 2, routeName: 'Middle' }
    const { container } = render(
      <TopoClimbListSection area={area} activeRoute={activeRoute} onClick={onClick} />
    )

    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveAttribute('id', 'c1')
    expect(items[0]).toHaveTextContent('1')
    expect(items[0]).toHaveTextContent('Left')
    expect(items[1]).toHaveAttribute('id', 'c2')
    expect(items[1]).toHaveClass('btn-accent')
    expect(items[2]).toHaveAttribute('id', 'c3')

    fireEvent.click(items[0])
    expect(onClick).toHaveBeenCalledWith(area.climbs[1], 1)

    fireEvent.mouseEnter(items[2])
    expect(highlightRoute).toHaveBeenCalledWith('c3')

    fireEvent.mouseLeave(items[2])
    expect(unHighlightRoute).toHaveBeenCalledWith('c3')
  })

  it('renders nothing for non-leaf areas', () => {
    const nonLeaf = { ...area, metadata: { leaf: false } }
    const { container } = render(
      <TopoClimbListSection area={nonLeaf} activeRoute={undefined} onClick={jest.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('TopoEditor', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTopoProps = undefined
    mockedSetActiveRoute.mockReturnValue(true)
  })

  it('renders instructions, sample images, climb selector and topo canvas', () => {
    const { container } = render(<TopoEditor area={area} />)

    expect(screen.getByText('Topo Images')).toBeInTheDocument()
    expect(screen.getByText('Climb Selector')).toBeInTheDocument()
    expect(screen.getByText(/Keyboard Shortcuts/)).toBeInTheDocument()
    expect(container.querySelectorAll('img')).toHaveLength(3)
    expect(mockTopoProps).toMatchObject({
      activeRoute: undefined,
      isEditor: true,
      image: expect.objectContaining({ src: expect.any(String) })
    })
    expect(setTerminationStyle).toHaveBeenCalledWith(ANCHOR)
    expect(toggleDrawing).toHaveBeenCalledWith(false)
    expect(scaleTopo).toHaveBeenCalledWith(1)
    expect(screen.getByTestId('scale-slider')).toHaveAttribute('data-disabled', 'true')
    expect(screen.getByText('Draw')).toBeInTheDocument()
    expect(screen.getByText('Reset').closest('.btn')).toHaveClass('btn-disabled')
  })

  it('selects a climb, activates route drawing and changes topo image', () => {
    const { container } = render(<TopoEditor area={area} />)
    const images = container.querySelectorAll('img')

    fireEvent.click(images[0])
    expect(mockTopoProps.image).toBeDefined()
    expect(setActiveRoute).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Middle'))
    expect(mockedSetActiveRoute).toHaveBeenCalledWith({
      id: 'c2',
      routeNumber: 2,
      routeName: 'Middle'
    })
    expect(mockTopoProps.activeRoute).toEqual({
      id: 'c2',
      routeNumber: 2,
      routeName: 'Middle'
    })
    expect(scaleTopo).toHaveBeenCalledWith(1)
    expect(setTerminationStyle).toHaveBeenCalledWith(ANCHOR)
    expect(screen.getByText('Middle').closest('li')).toHaveClass('btn-accent')
    expect(screen.getByTestId('scale-slider')).toHaveAttribute('data-disabled', 'false')

    jest.clearAllMocks()
    fireEvent.click(images[2])
    expect(mockTopoProps.activeRoute).toBeUndefined()
    expect(screen.getByText('Middle').closest('li')).not.toHaveClass('btn-accent')
    expect(setActiveRoute).not.toHaveBeenCalled()
  })

  it('starts drawing when a route has no existing path', () => {
    mockedSetActiveRoute.mockReturnValueOnce(false)
    render(<TopoEditor area={area} />)

    fireEvent.click(screen.getByText('Left'))
    expect(screen.getByText('Finish (Enter)')).toBeInTheDocument()
    expect(toggleDrawing).toHaveBeenLastCalledWith(true)
  })

  it('handles keyboard shortcuts and double click to finish drawing', () => {
    const { container } = render(<TopoEditor area={area} />)
    const wrapper = container.firstChild as HTMLElement
    const drawButton = screen.getByText('Draw').closest('.btn') as HTMLElement

    fireEvent.click(drawButton)
    expect(screen.getByText('Finish (Enter)')).toBeInTheDocument()
    expect(toggleDrawing).toHaveBeenLastCalledWith(true)

    fireEvent.keyUp(wrapper, { key: 'Escape' })
    expect(removeLastPoint).toHaveBeenCalledTimes(1)

    fireEvent.doubleClick(wrapper)
    expect(screen.getByText('Draw')).toBeInTheDocument()
    expect(toggleDrawing).toHaveBeenLastCalledWith(false)

    fireEvent.keyUp(wrapper, { key: 'Enter' })
    expect(screen.getByText('Finish (Enter)')).toBeInTheDocument()
    expect(toggleDrawing).toHaveBeenLastCalledWith(true)

    fireEvent.keyUp(wrapper, { key: 'a' })
    expect(removeLastPoint).toHaveBeenCalledTimes(1)

    fireEvent.doubleClick(wrapper)
    fireEvent.doubleClick(wrapper)
    expect(screen.getByText('Draw')).toBeInTheDocument()
  })

  it('resets route, changes termination style and scale', () => {
    const { container } = render(<TopoEditor area={area} />)
    const controls: HTMLElement[] = Array.from(container.querySelectorAll('div.btn'))
    // 0: draw, 1: reset, 2: anchor, 3: belay, 4: arrow
    expect(controls).toHaveLength(5)

    fireEvent.click(controls[1])
    expect(resetRouteTopo).toHaveBeenCalled()

    jest.clearAllMocks()
    fireEvent.click(controls[3])
    expect(setTerminationStyle).toHaveBeenLastCalledWith(BELAY)
    fireEvent.click(controls[4])
    expect(setTerminationStyle).toHaveBeenLastCalledWith(ARROW)
    fireEvent.click(controls[2])
    expect(setTerminationStyle).toHaveBeenLastCalledWith(ANCHOR)

    jest.clearAllMocks()
    fireEvent.click(screen.getByRole('button', { name: 'Change Scale' }))
    expect(scaleTopo).toHaveBeenLastCalledWith(1.5)
  })
})

describe('manageTopos page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedSetActiveRoute.mockReturnValue(true)
    mockedNotFound.mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND')
    })
  })

  it('exports route config and generates metadata', async () => {
    expect(topoDynamic).toBe('force-dynamic')
    expect(fetchCache).toBe('force-no-store')

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: { areaName: 'Yosemite' } })
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-1' }) })).resolves.toEqual({
      title: 'Manage topos in area Yosemite'
    })
    expect(mockedGetPageDataForEdit).toHaveBeenCalledWith('slug-1')

    mockedGetPageDataForEdit.mockResolvedValueOnce(null)
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-2' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: null })
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-3' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockRejectedValueOnce(new Error('API timeout'))
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-4' }) })).resolves.toEqual({})
  })

  it('renders topo editor for leaf areas and a notice for non-leaf areas', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce({ area })
    const element = await EditToposPage({ params: Promise.resolve({ slug: 'slug-1' }) })
    const { unmount } = render(element)
    expect(screen.getByTestId('topo-canvas')).toBeInTheDocument()
    expect(screen.getByText('Topo Images')).toBeInTheDocument()
    unmount()

    mockedGetPageDataForEdit.mockResolvedValueOnce({
      area: { ...area, metadata: { leaf: false } }
    })
    const nonLeafElement = await EditToposPage({ params: Promise.resolve({ slug: 'slug-2' }) })
    render(nonLeafElement)
    expect(screen.getByText(/Topo drawing is currently only avaible for areas with routes/)).toBeInTheDocument()
  })

  it('calls notFound when page data or area is missing', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce(null)
    await expect(EditToposPage({ params: Promise.resolve({ slug: 'slug-1' }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(mockedNotFound).toHaveBeenCalledTimes(1)

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: null })
    await expect(EditToposPage({ params: Promise.resolve({ slug: 'slug-2' }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(mockedNotFound).toHaveBeenCalledTimes(2)
  })
})
