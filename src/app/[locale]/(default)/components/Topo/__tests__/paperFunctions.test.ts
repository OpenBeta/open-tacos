/* eslint-disable @typescript-eslint/no-var-requires */
import type * as PaperFunctionsModule from '../paperFunctions'

jest.mock('paper', () => require('../../../../../../tests/paperMock').createPaperMock())
jest.mock('paperjs-offset', () => require('../../../../../../tests/paperMock').createPaperjsOffsetMock())

type PaperFunctions = typeof PaperFunctionsModule

let pf: PaperFunctions
let paper: any
let state: any

function setup (isEditor = true): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 600
  pf.initPaper(canvas, isEditor)
  return canvas
}

function drawTopoWithImage (src = '/topo.jpg'): any {
  const image = { src, width: 100, height: 100 }
  pf.drawTopo(image as any)
  return image
}

function getDrawingLayer (): any {
  const layers = state.layers.filter((layer: any) => layer.data != null && typeof layer.data === 'object' && layer.data.topoVersion === 1)
  return layers[layers.length - 1]
}

function getRouteGroup (id: string): any {
  return getDrawingLayer()?.getItem({ name: id })
}

function getRouteChild (id: string, childName: string): any {
  const group = getRouteGroup(id)
  return group?.children.find((child: any) => child.name === childName)
}

function getStrokeGroup (): any {
  return getDrawingLayer()?.children.find((child: any) => child.name === 'strokeGroup')
}

function getStrokePath (id: string): any {
  return getStrokeGroup()?.getItem({ name: id + 'topoStrokePath' })
}

function mouseUp (point: [number, number], item: any = {}, modifiers: any = { control: false }): void {
  state.tools[0].onMouseUp({ point: new paper.Point(point), item, modifiers })
}

function mouseMove (point: [number, number]): void {
  state.tools[0].onMouseMove({ point: new paper.Point(point) })
}

function drawRoute (id: string, routeNumber: number, points: Array<[number, number]>): void {
  pf.setActiveRoute({ id, routeNumber, routeName: id })
  pf.toggleDrawing(true)
  points.forEach(point => mouseUp(point))
  pf.toggleDrawing(false)
}

beforeEach(() => {
  jest.resetModules()
  const helper = require('../../../../../../tests/paperMock')
  helper.resetPaperMock()
  state = helper.paperMockState
  paper = require('paper').default
  pf = require('../paperFunctions')
})

describe('Topo paperFunctions', () => {
  describe('initPaper and drawTopo', () => {
    it('initializes paper once and hooks editor tool and view handlers', () => {
      const canvas = setup(true)
      expect(state.setupCalls).toBe(1)
      expect(state.view.element).toBe(canvas)
      expect(typeof state.tools[0].onMouseUp).toBe('function')
      expect(typeof state.tools[0].onMouseMove).toBe('function')
      expect(typeof state.view.onMouseDrag).toBe('function')
      expect(typeof state.view.onMouseDown).toBe('function')

      pf.initPaper(canvas, false)
      expect(state.setupCalls).toBe(1)
    })

    it('does not attach drawing tool handlers in non-editor mode', () => {
      setup(false)
      expect(state.setupCalls).toBe(1)
      expect(state.tools[0].onMouseUp).toBeNull()
      expect(state.tools[0].onMouseMove).toBeNull()
      expect(typeof state.view.onMouseDrag).toBe('function')
      expect(typeof state.view.onMouseDown).toBe('function')
    })

    it('draws the background, image and drawing layers scaled to fit width', () => {
      setup()
      drawTopoWithImage('/wide.jpg')
      const imageLayer = state.layers.find((layer: any) => layer.data === '/wide.jpg')
      const drawingLayer = getDrawingLayer()
      expect(imageLayer).toBeDefined()
      expect(imageLayer.scaleFactor).toBe(8)
      expect(drawingLayer.children.map((child: any) => child.name)).toEqual(['strokeGroup'])
      expect(state.project.activeLayer).toBe(drawingLayer)
      expect(state.project.activeLayer.children).toHaveLength(1)
    })

    it('scales tall images to fit height', () => {
      state.rasterWidth = 100
      state.rasterHeight = 200
      setup()
      drawTopoWithImage('/tall.jpg')
      const imageLayer = state.layers.find((layer: any) => layer.data === '/tall.jpg')
      expect(imageLayer.scaleFactor).toBe(6)
    })

    it('restores saved topo data on subsequent draws', () => {
      setup()
      drawTopoWithImage('/saved.jpg')
      drawRoute('c1', 1, [[0, 0], [10, 5]])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(1)

      pf.clearProject()
      expect(state.clearCount).toBe(1)
      expect(state.project.activeLayer).toBeNull()

      drawTopoWithImage('/saved.jpg')
      const restoredLayer = getDrawingLayer()
      expect(restoredLayer.children.map((child: any) => child.name).sort()).toEqual(['c1', 'strokeGroup'])
      expect(getStrokePath('c1')).toBeDefined()
      expect(pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'c1' })).toBe(true)
      expect(getRouteGroup('c1').children.map((child: any) => child.name)).toEqual(expect.arrayContaining([
        'topoPath',
        'topoNumber',
        'topoNumberBg',
        'topoPathTermination',
        'topoDashPath'
      ]))
    })
  })

  describe('route lifecycle', () => {
    it('rejects routes with an undefined id', () => {
      const log = jest.spyOn(console, 'log').mockImplementation(() => {})
      setup()
      drawTopoWithImage()
      expect(pf.setActiveRoute({ id: undefined, routeNumber: 1, routeName: 'No id' })).toBe(false)
      expect(log).toHaveBeenCalledWith('ERROR : Route id undefined')
      log.mockRestore()
    })

    it('creates route geometry lazily and reuses existing routes', () => {
      setup()
      drawTopoWithImage()
      expect(pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'Left' })).toBe(false)
      const group = getRouteGroup('c1')
      expect(group.data).toEqual({
        id: 'c1',
        routeNumber: 1,
        routeName: 'Left',
        scale: 1,
        sharesStartWith: []
      })
      expect(getRouteChild('c1', 'topoPath').strokeColor.value).toBe('black')
      expect(getRouteChild('c1', 'topoPathTermination').visible).toBe(false)
      expect(getRouteChild('c1', 'topoPathTermination').data).toEqual({ type: 'anchor' })
      expect(getStrokePath('c1')).toBeDefined()
      expect(getStrokePath('c1').opacity).toBe(1)

      expect(pf.setActiveRoute({ id: 'c1', routeNumber: 99, routeName: 'Changed' })).toBe(false)
      expect(getDrawingLayer().children.filter((child: any) => child.name === 'c1')).toHaveLength(1)

      pf.toggleDrawing(true)
      mouseUp([1, 2])
      expect(pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'Left' })).toBe(true)
    })

    it('works through setActiveRoute without a drawing layer', () => {
      setup()
      expect(pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'Left' })).toBe(false)
    })

    it('toggles drawing mode and removes the trailing draft point on finish', () => {
      setup()
      drawTopoWithImage()
      pf.toggleDrawing(true)
      pf.toggleDrawing(false)
      pf.removeLastPoint()
      pf.resetRouteTopo()
      pf.scaleTopo(2)
      pf.setTerminationStyle('arrow')

      pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'Left' })
      const termination = getRouteChild('c1', 'topoPathTermination')
      termination.visible = true
      pf.toggleDrawing(true)
      expect(termination.visible).toBe(false)
      mouseUp([0, 0])
      mouseUp([10, 0])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(2)
      pf.toggleDrawing(false)
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(1)
      expect(getRouteChild('c1', 'topoPathTermination').visible).toBe(true)
      expect(getRouteChild('c1', 'topoNumber').position).toEqual(expect.objectContaining({ x: 0, y: 0 }))
      expect(getRouteChild('c1', 'topoDashPath')).toBeDefined()
    })

    it('removes the last point and redraws path look when not drawing', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(2)
      pf.removeLastPoint()
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(1)
      expect(getRouteChild('c1', 'topoNumberBg').segments.length).toBeGreaterThan(0)
    })

    it('resets route graph and recreates a blank route', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(2)
      const firstGroup = getRouteGroup('c1')

      pf.resetRouteTopo()
      const newGroup = getRouteGroup('c1')
      expect(newGroup).not.toBe(firstGroup)
      expect(firstGroup.parent).toBeUndefined()
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(0)
      expect(getStrokePath('c1')).toBeDefined()
    })
  })

  describe('styles, colors and termination shapes', () => {
    it('highlights and unhighlights existing routes only', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0]])
      pf.highlightRoute('missing')
      pf.unHighlightRoute('missing')

      const group = getRouteGroup('c1')
      pf.highlightRoute('c1')
      expect(getRouteChild('c1', 'topoPath').strokeColor.value).toBe('red')
      expect(getRouteChild('c1', 'topoNumberBg').fillColor.value).toBe('red')
      expect(getRouteChild('c1', 'topoPathTermination').fillColor.value).toBe('red')
      expect(getDrawingLayer().children[getDrawingLayer().children.length - 1]).toBe(group)

      pf.unHighlightRoute('c1')
      expect(getRouteChild('c1', 'topoPath').strokeColor.value).toBe('black')
      expect(getRouteChild('c1', 'topoNumberBg').fillColor.value).toBe('black')
      expect(getRouteChild('c1', 'topoPathTermination').fillColor.value).toBe('black')
    })

    it('scales stroke widths, number fonts and termination geometry', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      pf.toggleDrawing(true)
      pf.scaleTopo(1.5)
      expect(getRouteGroup('c1').data.scale).toBe(1.5)
      expect(getRouteChild('c1', 'topoPath').strokeWidth).toBe(3)
      expect(getRouteChild('c1', 'topoNumber').fontSize).toBe(30)
      expect(getRouteChild('c1', 'topoNumberBg').strokeWidth).toBe(3)
      expect(getRouteChild('c1', 'topoDashPath').strokeWidth).toBe(7.5)
      expect(getRouteChild('c1', 'topoDashPath').dashArray).toEqual([15])
      expect(getStrokePath('c1').strokeWidth).toBe(10.5)

      pf.toggleDrawing(false)
      pf.scaleTopo(2)
      expect(getRouteGroup('c1').data.scale).toBe(2)
      expect(getRouteChild('c1', 'topoPath').strokeWidth).toBe(4)
      expect(getRouteChild('c1', 'topoNumber').fontSize).toBe(40)
      expect(getRouteChild('c1', 'topoNumberBg').pathData).not.toBe('')
    })

    it('draws anchor, arrow, belay and unknown termination styles', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      pf.removeLastPoint()
      const termination = getRouteChild('c1', 'topoPathTermination')

      pf.setTerminationStyle('anchor')
      expect(termination.data.type).toBe('anchor')
      expect(termination.pathData).not.toBe('')
      expect(termination.visible).toBe(true)
      expect(termination.strokeWidth).toBe(2)
      expect(termination.rotation).toBe(180)

      pf.setTerminationStyle('arrow')
      expect(termination.data.type).toBe('arrow')
      expect(state.offsetCalls).toHaveLength(1)
      expect(state.offsetCalls[0].offset).toBe(2.5)
      expect(state.offsetCalls[0].options).toEqual({ cap: 'round', join: 'round' })
      expect(termination.pathData).not.toBe('')

      pf.setTerminationStyle('belay')
      expect(termination.data.type).toBe('belay')
      expect(termination.fillRule).toBe('evenodd')
      expect(termination.pathData).not.toBe('')

      const pathData = termination.pathData
      pf.setTerminationStyle('unknown')
      expect(termination.data.type).toBe('unknown')
      expect(termination.pathData).toBe(pathData)
      expect(termination.visible).toBe(true)

      pf.scaleTopo(1.25)
      expect(termination.strokeWidth).toBe(2.5)
    })

    it('uses pathData transfer between stroke and route paths', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      expect(getStrokePath('c1').pathData).toBe(getRouteChild('c1', 'topoPath').pathData)
    })

    it('clears project safely when nothing has been drawn yet', () => {
      setup()
      pf.clearProject()
      expect(state.clearCount).toBe(1)
    })
  })

  describe('zoom and pan handlers', () => {
    function wheelEvent (overrides: Partial<Record<string, any>> = {}): any {
      return {
        clientX: 100,
        clientY: 80,
        currentTarget: { offsetLeft: 10, offsetTop: 20, width: 800, height: 600 },
        deltaY: -100,
        preventDefault: jest.fn(),
        ...overrides
      }
    }

    it('zooms in via mouse wheel and clamps bounds near edges', () => {
      setup()
      const event = wheelEvent()
      pf.zoomViaWheel(event)
      expect(state.viewScales).toHaveLength(1)
      expect(state.viewScales[0].factor).toBeCloseTo(1.1)
      expect(state.viewScales[0].center).toEqual(expect.objectContaining({ x: 90, y: 60 }))
      expect(event.preventDefault).toHaveBeenCalled()
      expect(state.view.zoom).toBeCloseTo(1.1)

      state.view.zoom = 1
      state.view.center = new paper.Point(400, 300)
      state.view.bounds = { x: 10, y: 20, width: 795, height: 590 }
      pf.zoomViaWheel(wheelEvent())
      expect(state.view.center).toEqual(expect.objectContaining({ x: 395, y: 290 }))

      state.view.zoom = 1
      state.view.center = new paper.Point(400, 300)
      state.view.bounds = { x: -5, y: -8, width: 100, height: 100 }
      pf.zoomViaWheel(wheelEvent())
      expect(state.view.center).toEqual(expect.objectContaining({ x: 405, y: 308 }))
    })

    it('blocks zooming out below minimum and above maximum', () => {
      setup()
      const zoomOut = wheelEvent({ deltaY: 100 })
      pf.zoomViaWheel(zoomOut)
      expect(zoomOut.preventDefault).toHaveBeenCalled()
      expect(state.viewScales).toHaveLength(0)

      state.view.zoom = 1.5
      const zoomOutAllowed = wheelEvent({ deltaY: 100 })
      pf.zoomViaWheel(zoomOutAllowed)
      expect(state.viewScales).toHaveLength(1)
      expect(state.viewScales[0].factor).toBeCloseTo(1 / 1.1)
      expect(zoomOutAllowed.preventDefault).toHaveBeenCalled()

      state.view.zoom = 4
      const tooFar = wheelEvent({ deltaY: -100 })
      pf.zoomViaWheel(tooFar)
      expect(tooFar.preventDefault).toHaveBeenCalled()
      expect(state.viewScales).toHaveLength(1)
    })

    it('pans with ctrl-drag and clamps pan to image bounds', () => {
      setup()
      state.view.bounds = { x: 100, y: 100, width: 400, height: 300 }
      state.view.center = new paper.Point(400, 300)
      state.view.onMouseDown({ point: new paper.Point(10, 10) })

      state.view.onMouseDrag({ modifiers: { control: false }, point: new paper.Point(5, 4) })
      expect(state.view.center).toEqual(expect.objectContaining({ x: 400, y: 300 }))

      state.view.onMouseDrag({ modifiers: { control: true }, point: new paper.Point(5, 4) })
      expect(state.view.center).toEqual(expect.objectContaining({ x: 405, y: 306 }))

      state.view.bounds = { x: 0, y: 0, width: 800, height: 600 }
      state.view.center = new paper.Point(400, 300)
      state.view.onMouseDrag({ modifiers: { control: true }, point: new paper.Point(5, 4) })
      expect(state.view.center).toEqual(expect.objectContaining({ x: 400, y: 300 }))
    })
  })

  describe('tool mouse handlers', () => {
    it('ignores clicks with ctrl modifier while drawing', () => {
      setup()
      drawTopoWithImage()
      pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'Left' })
      pf.toggleDrawing(true)
      mouseUp([1, 2], {}, { control: true })
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(0)
    })

    it('smooths and updates the draft path while drawing', () => {
      setup()
      drawTopoWithImage()
      pf.setActiveRoute({ id: 'c1', routeNumber: 1, routeName: 'Left' })
      pf.toggleDrawing(true)

      mouseMove([1, 1])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(0)

      mouseUp([2, 2])
      mouseMove([3, 3])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(2)
      expect(getRouteChild('c1', 'topoPath').segments[1].point).toEqual(expect.objectContaining({ x: 3, y: 3 }))

      mouseMove([4, 4])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(2)
      expect(getRouteChild('c1', 'topoPath').segments[1].point).toEqual(expect.objectContaining({ x: 4, y: 4 }))
      const namedChildren = getDrawingLayer().children.filter((child: any) => child.name != null).map((child: any) => child.name)
      expect(namedChildren).toEqual(['strokeGroup', 'c1'])

      mouseMove([5, 5])
      expect(getRouteChild('c1', 'topoPath').segments).toHaveLength(2)
    })

    it('starts a route from an existing shared route and updates route numbers', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      drawRoute('c3', 3, [[0, 0], [12, 0]])
      getRouteGroup('c1').data.sharesStartWith = ['c3']

      pf.setActiveRoute({ id: 'c2', routeNumber: 2, routeName: 'Middle' })
      pf.toggleDrawing(true)
      mouseUp([5, 0], getRouteGroup('c1'))

      expect(getRouteGroup('c2').data.sharesStartWith).toEqual(expect.arrayContaining(['c1', 'c3']))
      expect(getRouteGroup('c3').data.sharesStartWith).toContain('c2')
      expect(getRouteGroup('c1').data.sharesStartWith).toEqual(expect.arrayContaining(['c2', 'c3']))
      expect(getRouteChild('c1', 'topoNumber').content).toBe('1,2,3')
      expect(getRouteChild('c2', 'topoNumber').content).toBe('1,2,3')
      expect(getRouteChild('c3', 'topoNumber').content).toBe('1,2,3')
      expect(getRouteChild('c2', 'topoPath').segments).toHaveLength(2)
      expect(getRouteChild('c2', 'topoPath').segments[1].point).toEqual(expect.objectContaining({ x: 5, y: 0 }))
    })

    it('joins the active route into an existing route', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      pf.setActiveRoute({ id: 'c2', routeNumber: 2, routeName: 'Middle' })
      pf.toggleDrawing(true)
      mouseUp([30, 10])

      mouseUp([10, 1], getRouteGroup('c1'))

      const c2Path = getRouteChild('c2', 'topoPath')
      expect(c2Path.segments.length).toBeGreaterThan(0)
      expect(getRouteChild('c2', 'topoPathTermination').data.type).toBe('anchor')
      // route is joined and deactivated
      pf.toggleDrawing(true)
      expect(getRouteChild('c2', 'topoPathTermination').visible).toBe(false)
    })

    it('adds dash segments on click in non-drawing mode and removes existing ones', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      pf.removeLastPoint()
      const curve = {
        point1: new paper.Point(0, 0),
        point2: new paper.Point(10, 0),
        points: [new paper.Point(0, 0), new paper.Point(10, 0), new paper.Point(20, 0)]
      }
      state.hitTestHandler = () => ({ item: { id: 'other' }, location: { curve } })

      mouseUp([5, 0], getRouteGroup('c1'))

      const routeGroup = getRouteGroup('c1')
      const dashPath = getRouteChild('c1', 'topoDashPath')
      const topoPath = getRouteChild('c1', 'topoPath')
      expect(dashPath.children).toHaveLength(1)
      const selection = dashPath.children[0]
      expect(selection.name).toBe('c1DashSegment')
      expect(selection.strokeColor.value).toBe('red')
      expect(selection.strokeWidth).toBe(6)
      expect(selection.segments).toHaveLength(2)
      expect(selection.segments[0].handleOut).toEqual(expect.objectContaining({ x: 10, y: 0 }))
      expect(routeGroup.children.indexOf(dashPath)).toBeGreaterThan(routeGroup.children.indexOf(topoPath))

      state.hitTestHandler = () => ({ item: selection, location: { curve } })
      mouseUp([5, 0], routeGroup)
      expect(dashPath.children).toHaveLength(0)
    })

    it('clips dash segments against termination and number background', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      pf.removeLastPoint()
      const termination = getRouteChild('c1', 'topoPathTermination')
      const numberBg = getRouteChild('c1', 'topoNumberBg')
      state.intersectTargets.add(termination)
      state.intersectTargets.add(numberBg)
      const curve = {
        point1: new paper.Point(0, 0),
        point2: new paper.Point(10, 0),
        points: [new paper.Point(0, 0), new paper.Point(10, 0), new paper.Point(20, 0)]
      }
      state.hitTestHandler = () => ({ item: { id: 'other' }, location: { curve } })

      mouseUp([5, 0], getRouteGroup('c1'))
      const dashPath = getRouteChild('c1', 'topoDashPath')
      expect(dashPath.children).toHaveLength(1)
      expect(dashPath.children[0].segments.length).toBeGreaterThan(0)
    })

    it('ignores non-drawing clicks without a hit or route item', () => {
      setup()
      drawTopoWithImage()
      drawRoute('c1', 1, [[0, 0], [10, 0], [20, 0]])
      pf.removeLastPoint()
      state.hitTestHandler = () => null

      mouseUp([5, 0], getRouteGroup('c1'))
      mouseUp([5, 0], { name: 'not-a-route' })
      mouseUp([5, 0], {})
      expect(getRouteChild('c1', 'topoDashPath').children).toHaveLength(0)
    })
  })
})
