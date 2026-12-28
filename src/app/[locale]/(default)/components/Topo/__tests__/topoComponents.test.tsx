import { fireEvent, render } from '@testing-library/react'
import { Topo } from '../Topo'
import { clearProject, drawTopo, initPaper, zoomViaWheel } from '../paperFunctions'

jest.mock('../paperFunctions', () => ({
  clearProject: jest.fn(),
  drawTopo: jest.fn(),
  initPaper: jest.fn(),
  zoomViaWheel: jest.fn()
}))

const image = { src: '/topo-one.jpg', width: 100, height: 100 } as any
const secondImage = { src: '/topo-two.jpg', width: 100, height: 100 } as any
const activeRoute = { id: 'climb-1', routeNumber: 1, routeName: 'Left' }

describe('Topo canvas wrapper', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('initializes paper, draws topo image and handles wheel zoom', () => {
    const { container, rerender } = render(
      <Topo activeRoute={activeRoute} image={image} isEditor />
    )

    const canvas = container.querySelector('canvas') as HTMLCanvasElement
    expect(canvas).toHaveClass('w-full', 'h-screen-80')
    expect(initPaper).toHaveBeenCalledWith(canvas, true)
    expect(drawTopo).toHaveBeenCalledWith(image)
    expect(clearProject).toHaveBeenCalled()

    const wheelEvent = new WheelEvent('wheel', { deltaY: -120, cancelable: true })
    canvas.dispatchEvent(wheelEvent)
    expect(zoomViaWheel).toHaveBeenCalledTimes(1)

    jest.clearAllMocks()
    rerender(<Topo activeRoute={activeRoute} image={secondImage} isEditor={false} />)
    expect(clearProject).toHaveBeenCalled()
    expect(drawTopo).toHaveBeenCalledWith(secondImage)
    expect(initPaper).not.toHaveBeenCalled()
  })

  it('logs keyup events from the canvas', () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {})
    const { container } = render(<Topo activeRoute={undefined} image={image} isEditor={false} />)
    fireEvent.keyUp(container.querySelector('canvas') as HTMLCanvasElement, { key: 'Enter' })
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })
})
