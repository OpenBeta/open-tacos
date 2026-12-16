/* Lightweight in-memory Paper.js mock for testing Topo drawing logic in jsdom. */

export interface PaperMockState {
  project: any
  view: any
  tools: any[]
  layers: any[]
  setupCalls: number
  clearCount: number
  viewScales: Array<{ factor: number, center: any }>
  offsetCalls: Array<{ path: any, offset: number, options: any }>
  hitTestHandler: ((point: any) => any) | null
  intersectTargets: Set<any>
  rasterWidth: number
  rasterHeight: number
}

export const paperMockState: PaperMockState = {
  project: null,
  view: null,
  tools: [],
  layers: [],
  setupCalls: 0,
  clearCount: 0,
  viewScales: [],
  offsetCalls: [],
  hitTestHandler: null,
  intersectTargets: new Set(),
  rasterWidth: 100,
  rasterHeight: 50
}

export function resetPaperMock (): void {
  paperMockState.project = null
  paperMockState.view = null
  paperMockState.tools = []
  paperMockState.layers = []
  paperMockState.setupCalls = 0
  paperMockState.clearCount = 0
  paperMockState.viewScales = []
  paperMockState.offsetCalls = []
  paperMockState.hitTestHandler = null
  paperMockState.intersectTargets = new Set()
  paperMockState.rasterWidth = 100
  paperMockState.rasterHeight = 50
}

class MockColor {
  value: string
  constructor (input: any) {
    this.value = typeof input === 'string' ? input : String(input?.value ?? input)
  }
}

class MockPoint {
  x: number
  y: number
  constructor (x: any = 0, y?: number) {
    if (Array.isArray(x)) {
      this.x = Number(x[0])
      this.y = Number(x[1])
    } else if (x instanceof MockPoint || (x != null && typeof x === 'object' && 'x' in x)) {
      this.x = Number(x.x)
      this.y = Number(x.y)
    } else {
      this.x = Number(x)
      this.y = Number(y ?? 0)
    }
  }

  add (other: any): MockPoint {
    const p = new MockPoint(other)
    return new MockPoint(this.x + p.x, this.y + p.y)
  }

  subtract (other: any): MockPoint {
    const p = new MockPoint(other)
    return new MockPoint(this.x - p.x, this.y - p.y)
  }

  multiply (factor: number): MockPoint {
    return new MockPoint(this.x * factor, this.y * factor)
  }

  clone (): MockPoint {
    return new MockPoint(this.x, this.y)
  }

  get angle (): number {
    return Math.atan2(this.y, this.x) * (180 / Math.PI)
  }
}

class MockSize {
  width: number
  height: number
  constructor (width: any = 0, height?: number) {
    if (width != null && typeof width === 'object' && !Array.isArray(width)) {
      this.width = Number(width.width)
      this.height = Number(width.height)
    } else if (Array.isArray(width)) {
      this.width = Number(width[0])
      this.height = Number(width[1])
    } else {
      this.width = Number(width)
      this.height = Number(height ?? 0)
    }
  }
}

class MockRect {
  x: number
  y: number
  width: number
  height: number
  constructor (x = 0, y = 0, width = 0, height = 0) {
    this.x = x
    this.y = y
    this.width = width
    this.height = height
  }

  expand (amount: number): MockRect {
    return new MockRect(this.x - amount, this.y - amount, this.width + amount * 2, this.height + amount * 2)
  }
}

class MockSegment {
  point: MockPoint
  handleIn: MockPoint
  handleOut: MockPoint
  parent: any
  constructor (point?: any, handleIn?: any, handleOut?: any) {
    if (point != null && typeof point === 'object' && !Array.isArray(point) && !(point instanceof MockPoint) && 'point' in point) {
      this.point = new MockPoint(point.point)
      this.handleIn = new MockPoint(point.handleIn ?? [0, 0])
      this.handleOut = new MockPoint(point.handleOut ?? [0, 0])
    } else {
      this.point = new MockPoint(point)
      this.handleIn = new MockPoint(handleIn ?? [0, 0])
      this.handleOut = new MockPoint(handleOut ?? [0, 0])
    }
    this.parent = undefined
  }

  get index (): number {
    return this.parent != null ? this.parent.segments.indexOf(this) : -1
  }

  remove (): void {
    if (this.parent != null) {
      const idx = this.parent.segments.indexOf(this)
      if (idx >= 0) this.parent.segments.splice(idx, 1)
    }
  }

  clone (): MockSegment {
    return new MockSegment(this.point.clone(), this.handleIn.clone(), this.handleOut.clone())
  }
}

function attach (item: any, props: any): void {
  if (props?.parent != null) {
    props.parent.addChild(item)
  } else if (props?.insert !== false && paperMockState.project?.activeLayer != null && item.autoInsert !== false) {
    paperMockState.project.activeLayer.addChild(item)
  }
}

class MockItem {
  className = 'Item'
  name: any
  data: any
  parent: any
  children: any[]
  autoInsert = true
  _props: Record<string, any> = {}
  constructor (props: any = {}) {
    this.name = props.name ?? null
    this.data = props.data
    this.parent = undefined
    this.children = []
    for (const [key, value] of Object.entries(props)) {
      if (['name', 'data', 'parent', 'children', 'segments', 'insert'].includes(key)) continue
      (this as Record<string, any>)[key] = value
    }
  }

  addChild (child: any): any {
    if (child.parent != null && child.parent !== this) {
      child.parent.removeChild(child)
    }
    child.parent = this
    if (!this.children.includes(child)) this.children.push(child)
    return child
  }

  removeChild (child: any): void {
    const idx = this.children.indexOf(child)
    if (idx >= 0) this.children.splice(idx, 1)
  }

  remove (): this {
    if (this.parent != null) {
      this.parent.removeChild(this)
      this.parent = undefined
    }
    return this
  }

  bringToFront (): this {
    if (this.parent != null) {
      const siblings = this.parent.children
      const idx = siblings.indexOf(this)
      if (idx >= 0) {
        siblings.splice(idx, 1)
        siblings.push(this)
      }
    }
    return this
  }

  sendToBack (): this {
    if (this.parent != null) {
      const siblings = this.parent.children
      const idx = siblings.indexOf(this)
      if (idx >= 0) {
        siblings.splice(idx, 1)
        siblings.unshift(this)
      }
    }
    return this
  }

  insertBelow (target: any): this {
    if (this.parent != null && target?.parent === this.parent) {
      const siblings: any[] = this.parent.children
      const current: number = siblings.indexOf(this)
      if (current >= 0) siblings.splice(current, 1)
      const targetIndex: number = siblings.indexOf(target)
      siblings.splice(targetIndex >= 0 ? targetIndex : siblings.length, 0, this)
    }
    return this
  }

  insertAbove (target: any): this {
    if (this.parent != null && target?.parent === this.parent) {
      const siblings: any[] = this.parent.children
      const current: number = siblings.indexOf(this)
      if (current >= 0) siblings.splice(current, 1)
      const targetIndex: number = siblings.indexOf(target)
      siblings.splice(targetIndex >= 0 ? targetIndex + 1 : siblings.length, 0, this)
    }
    return this
  }

  set (props: Record<string, any>): this {
    for (const [key, value] of Object.entries(props)) {
      if (key === 'parent') {
        this.parent = value
      } else {
        (this as Record<string, any>)[key] = value
      }
    }
    return this
  }

  getItem (options: { name?: string }): any {
    for (const child of this.children) {
      if (options.name === undefined || child.name === options.name) return child
      const nested = child.getItem?.(options)
      if (nested != null) return nested
    }
    return null
  }

  isChild (child: any): boolean {
    return this.children.includes(child)
  }

  clone (): any {
    return deserializeItem(serializeItem(this))
  }
}

class MockGroup extends MockItem {
  className = 'Group'
  scaleFactor = 1
  get bounds (): MockRect {
    return new MockRect(0, 0, 100 * this.scaleFactor, 100 * this.scaleFactor)
  }

  constructor (props: any = {}) {
    super(props)
    if (Array.isArray(props.children)) {
      props.children.forEach((child: any) => this.addChild(child))
    }
    attach(this, props)
  }

  scale (factor: number): this {
    this.scaleFactor *= factor
    return this
  }
}

class MockLayer extends MockGroup {
  className = 'Layer'
  constructor (props: any = {}) {
    const savedActive = paperMockState.project?.activeLayer
    super({ ...props, parent: null, insert: false })
    this.autoInsert = false
    if (paperMockState.project != null) {
      paperMockState.project.layers.push(this)
    }
    paperMockState.layers.push(this)
    if (paperMockState.project != null && savedActive != null) {
      paperMockState.project.activeLayer = savedActive
    }
  }

  activate (): this {
    if (paperMockState.project != null) paperMockState.project.activeLayer = this
    return this
  }

  exportJSON (): string {
    return JSON.stringify({ children: this.children.map(serializeItem) })
  }

  importJSON (json: string): void {
    const parsed = JSON.parse(json)
    this.children = []
    for (const childData of parsed.children ?? []) {
      const child = deserializeItem(childData)
      child.parent = this
      this.children.push(child)
    }
  }
}

class MockRaster extends MockItem {
  className = 'Raster'
  width: number
  height: number
  constructor (props: any = {}) {
    super({ ...props })
    this.width = props.width ?? paperMockState.rasterWidth
    this.height = props.height ?? paperMockState.rasterHeight
    attach(this, props)
  }
}

class MockPointText extends MockItem {
  className = 'PointText'
  content: any
  fillColor: any
  fontSize: number
  _position: MockPoint
  constructor (props: any = {}) {
    super(props)
    this.content = props.content
    this.fillColor = props.fillColor
    this.fontSize = props.fontSize
    this._position = new MockPoint(props.position ?? [0, 0])
    attach(this, props)
  }

  get position (): MockPoint {
    return this._position
  }

  set position (point: any) {
    this._position = new MockPoint(point)
  }

  get bounds (): MockRect {
    const size = this.fontSize ?? 20
    return new MockRect(this._position.x, this._position.y, size, size)
  }
}

class MockPath extends MockItem {
  className = 'Path'
  segments: MockSegment[]
  _pathData?: string
  _position: MockPoint
  _smooth?: any
  constructor (props: any = {}) {
    const isArray = Array.isArray(props)
    const options = isArray ? {} : props
    super(options)
    this.segments = []
    const segmentInputs = isArray ? props : (options.segments ?? [])
    for (const input of segmentInputs) {
      const segment = input instanceof MockSegment
        ? input
        : new MockSegment(input)
      segment.parent = this
      this.segments.push(segment)
    }
    this._position = new MockPoint(options.position ?? [0, 0])
    attach(this, options)
  }

  add (pointOrSegment: any): MockSegment {
    const segment = pointOrSegment instanceof MockSegment
      ? pointOrSegment
      : new MockSegment(pointOrSegment)
    segment.parent = this
    this.segments.push(segment)
    return segment
  }

  addSegment (point: any): MockSegment {
    return this.add(point)
  }

  addSegments (segments: any[]): this {
    for (const segment of segments) this.add(segment)
    return this
  }

  addChild (child: any): any {
    if (this.parent != null && child.parent !== this) {
      // allow a stroke path selection to move under a compound path
    }
    return super.addChild(child)
  }

  get firstSegment (): MockSegment | undefined {
    return this.segments[0]
  }

  get lastSegment (): MockSegment | undefined {
    return this.segments[this.segments.length - 1]
  }

  get length (): number {
    let total = 0
    for (let i = 1; i < this.segments.length; i++) {
      const a = this.segments[i - 1].point
      const b = this.segments[i].point
      total += Math.hypot(b.x - a.x, b.y - a.y)
    }
    return total
  }

  get pathData (): string {
    return this.segments
      .map((segment, index) => `${index === 0 ? 'M' : 'L'}${segment.point.x},${segment.point.y}`)
      .join(' ')
  }

  set pathData (value: string) {
    this._pathData = value
    const segments: MockSegment[] = []
    const regex = /([ML])(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g
    let match: RegExpExecArray | null
    while ((match = regex.exec(value ?? '')) != null) {
      const segment = new MockSegment(new MockPoint(Number(match[2]), Number(match[3])))
      segment.parent = this
      segments.push(segment)
    }
    this.segments = segments
  }

  get bounds (): MockRect {
    if (this.segments.length === 0) return new MockRect()
    const xs = this.segments.map(segment => segment.point.x)
    const ys = this.segments.map(segment => segment.point.y)
    const minX = Math.min(...xs)
    const minY = Math.min(...ys)
    return new MockRect(minX, minY, Math.max(...xs) - minX, Math.max(...ys) - minY)
  }

  get position (): MockPoint {
    return this._position
  }

  set position (point: any) {
    this._position = new MockPoint(point)
  }

  smooth (options: any): this {
    this._smooth = options
    return this
  }

  getNearestLocation (point: any): { point: MockPoint, index: number } {
    const target = new MockPoint(point)
    let bestIndex = 0
    let bestDistance = Infinity
    this.segments.forEach((segment, index) => {
      const distance = Math.hypot(segment.point.x - target.x, segment.point.y - target.y)
      if (distance < bestDistance) {
        bestDistance = distance
        bestIndex = index
      }
    })
    return {
      point: this.segments[bestIndex]?.point.clone() ?? target,
      index: bestIndex
    }
  }

  splitAt (location: any): MockPath {
    const index = Math.max(0, Math.min(location?.index ?? 0, this.segments.length - 1))
    const allSegments = this.segments
    const before = allSegments.slice(0, index + 1)
    const after = allSegments.slice(index)
    const split = new MockPath({
      insert: false,
      segments: after.length > 0 ? after.map(segment => segment.clone()) : [new MockSegment(new MockPoint(0, 0))]
    })
    this.segments = before
    this.segments.forEach(segment => { segment.parent = this })
    return split
  }

  getTangentAt (_length: number): MockPoint {
    return new MockPoint(1, 0)
  }

  getPointAt (_length: number): MockPoint {
    return this.lastSegment?.point.clone() ?? new MockPoint(0, 0)
  }

  intersects (other: any): boolean {
    return paperMockState.intersectTargets.has(other)
  }

  getIntersections (_other: any): Array<{ point: MockPoint, index: number }> {
    return [{
      point: this.lastSegment?.point.clone() ?? new MockPoint(0, 0),
      index: Math.max(0, this.segments.length - 1)
    }]
  }

  clone (): MockPath {
    return deserializeItem(serializeItem(this)) as MockPath
  }
}

class MockRectangle extends MockPath {
  constructor (args: any = {}, maybeSize?: any) {
    let x = 0
    let y = 0
    let width = 0
    let height = 0
    const isRect = args instanceof MockRect || (args != null && typeof args === 'object' && 'width' in args && !('point' in args) && !('size' in args) && !Array.isArray(args))
    if (isRect) {
      x = args.x ?? 0
      y = args.y ?? 0
      width = args.width ?? 0
      height = args.height ?? 0
      if (maybeSize != null) {
        width = maybeSize.width ?? width
        height = maybeSize.height ?? height
      }
    } else if (!Array.isArray(args)) {
      const p = new MockPoint(args?.point ?? [0, 0])
      const s = new MockSize(args?.size ?? [0, 0])
      x = p.x
      y = p.y
      width = s.width
      height = s.height
    }
    super({
      ...(isRect || Array.isArray(args) ? {} : args),
      insert: false,
      segments: [
        new MockPoint(x, y),
        new MockPoint(x + width, y),
        new MockPoint(x + width, y + height),
        new MockPoint(x, y + height)
      ]
    })
    attach(this, isRect || Array.isArray(args) ? {} : args)
  }
}

class MockCircle extends MockPath {
  constructor (centerArg: any = [0, 0], radius?: number) {
    const center: MockPoint = centerArg instanceof MockPoint
      ? centerArg
      : centerArg != null && typeof centerArg === 'object' && 'center' in centerArg
        ? new MockPoint(centerArg.center)
        : new MockPoint(centerArg)
    const r: number = Number(centerArg?.radius ?? radius ?? 0)
    const isObj = centerArg != null && typeof centerArg === 'object' && 'center' in centerArg
    super({
      ...(isObj ? centerArg : {}),
      insert: false,
      segments: [
        new MockPoint(center.x + r, center.y),
        new MockPoint(center.x, center.y + r),
        new MockPoint(center.x - r, center.y),
        new MockPoint(center.x, center.y - r)
      ]
    })
    attach(this, isObj ? centerArg : {})
  }
}

class MockLine extends MockPath {
  constructor (props: any = {}) {
    super({ ...props })
  }
}

;(MockPath as any).Rectangle = MockRectangle
;(MockPath as any).Circle = MockCircle
;(MockPath as any).Line = MockLine

class MockCompoundPath extends MockItem {
  className = 'CompoundPath'
  _pathData?: string
  _position: MockPoint
  constructor (props: any = {}) {
    super(props)
    this.children = []
    for (const child of props.children ?? []) {
      this.addChild(child)
    }
    this._position = new MockPoint(props.position ?? [0, 0])
    this._pathData = props.pathData
    attach(this, props)
  }

  addChild (child: any): any {
    if (child.parent != null && child.parent !== this) child.parent.removeChild?.(child)
    return super.addChild(child)
  }

  get pathData (): string {
    if (this._pathData != null) return this._pathData
    return this.children.map(child => child.pathData ?? '').filter(Boolean).join(' ')
  }

  set pathData (value: string) {
    this._pathData = value
  }

  get position (): MockPoint {
    return this._position
  }

  set position (point: any) {
    this._position = new MockPoint(point)
  }

  clone (): MockCompoundPath {
    return deserializeItem(serializeItem(this)) as MockCompoundPath
  }
}

class MockTool {
  onMouseUp: ((event: any) => void) | null = null
  onMouseMove: ((event: any) => void) | null = null
  constructor () {
    paperMockState.tools.push(this)
  }
}

function serializeValue (value: any): any {
  if (value instanceof MockColor) return { __color: value.value }
  if (value instanceof MockPoint) return { __point: [value.x, value.y] }
  if (value instanceof MockSegment) return { point: [value.point.x, value.point.y] }
  if (Array.isArray(value)) return value.map(serializeValue)
  if (value != null && typeof value === 'object') {
    const result: Record<string, any> = {}
    for (const [key, nested] of Object.entries(value)) {
      result[key] = serializeValue(nested)
    }
    return result
  }
  return value
}

function deserializeValue (value: any): any {
  if (value == null) return value
  if (Array.isArray(value)) return value.map(deserializeValue)
  if (typeof value === 'object') {
    if ('__color' in value) return new MockColor(value.__color)
    if ('__point' in value) return new MockPoint(value.__point)
    const result: Record<string, any> = {}
    for (const [key, nested] of Object.entries(value)) result[key] = deserializeValue(nested)
    return result
  }
  return value
}

const SERIALIZED_KEYS = [
  'strokeColor',
  'fillColor',
  'strokeWidth',
  'strokeCap',
  'strokeJoin',
  'fullySelected',
  'fontSize',
  'content',
  'visible',
  'opacity',
  'dashArray',
  'fillRule',
  'rotation',
  'source'
]

function serializeItem (item: any): any {
  const props: Record<string, any> = {}
  for (const key of SERIALIZED_KEYS) {
    if (item[key] !== undefined) props[key] = serializeValue(item[key])
  }
  if (item._pathData !== undefined) props.pathData = item._pathData
  if (item._position !== undefined) props.position = serializeValue(item._position)
  return {
    className: item.className,
    name: item.name,
    data: serializeValue(item.data),
    props,
    segments: item.segments?.map((segment: any) => ({
      point: [segment.point.x, segment.point.y],
      handleIn: [segment.handleIn.x, segment.handleIn.y],
      handleOut: [segment.handleOut.x, segment.handleOut.y]
    })),
    children: item.children?.map(serializeItem)
  }
}

function deserializeItem (data: any): any {
  const props: Record<string, any> = { ...deserializeValue(data.props), name: data.name, data: deserializeValue(data.data), insert: false }
  let item: any
  switch (data.className) {
    case 'Group':
      item = new MockGroup({ ...props, children: [] })
      break
    case 'Layer':
      item = new MockLayer({ ...props, children: [] })
      break
    case 'Raster':
      item = new MockRaster(props)
      break
    case 'PointText':
      item = new MockPointText(props)
      break
    case 'CompoundPath':
      item = new MockCompoundPath({ ...props, children: [] })
      break
    case 'Path':
    default:
      item = new MockPath({ ...props, segments: [] })
      break
  }
  if (data.segments != null) {
    item.segments = data.segments.map((segmentData: any) => {
      const segment = new MockSegment(
        new MockPoint(segmentData.point),
        new MockPoint(segmentData.handleIn),
        new MockPoint(segmentData.handleOut)
      )
      segment.parent = item
      return segment
    })
  }
  if (data.children != null) {
    for (const childData of data.children) {
      const child = deserializeItem(childData)
      child.parent = item
      if (item.children == null) item.children = []
      item.children.push(child)
    }
  }
  return item
}

export function createPaperjsOffsetMock (): Record<string, any> {
  return {
    __esModule: true,
    PaperOffset: {
      offsetStroke: (path: any, offset: number, options: any) => {
        paperMockState.offsetCalls.push({ path, offset, options })
        return path
      }
    }
  }
}

export function createPaperMock (): Record<string, any> {
  const paper: Record<string, any> = {
    Path: MockPath,
    CompoundPath: MockCompoundPath,
    Group: MockGroup,
    Layer: MockLayer,
    Raster: MockRaster,
    PointText: MockPointText,
    Point: MockPoint,
    Size: MockSize,
    Color: MockColor,
    Segment: MockSegment,
    Tool: MockTool,
    setup (canvas: any) {
      paperMockState.setupCalls++
      const view = {
        size: { width: 800, height: 600 },
        bounds: { x: 0, y: 0, width: 800, height: 600 },
        center: new MockPoint(400, 300),
        zoom: 1,
        element: canvas,
        onMouseDrag: null as any,
        onMouseDown: null as any,
        scale (factor: number, center: any) {
          view.zoom *= factor
          paperMockState.viewScales.push({ factor, center })
        },
        viewToProject (point: any) {
          const p = new MockPoint(point)
          return new MockPoint(p.x / view.zoom, p.y / view.zoom)
        }
      }
      const project = {
        view,
        layers: [] as any[],
        activeLayer: null as any,
        clear () {
          paperMockState.clearCount++
          this.layers = []
          this.activeLayer = null
        },
        hitTest (point: any) {
          return paperMockState.hitTestHandler != null ? paperMockState.hitTestHandler(point) : null
        }
      }
      paperMockState.project = project
      paperMockState.view = view
    }
  }

  Object.defineProperty(paper, 'project', {
    get () {
      return paperMockState.project
    },
    set (value) {
      paperMockState.project = value
    }
  })
  Object.defineProperty(paper, 'view', {
    get () {
      return paperMockState.project?.view
    }
  })

  return {
    __esModule: true,
    default: paper,
    Path: MockPath,
    CompoundPath: MockCompoundPath,
    Group: MockGroup,
    Layer: MockLayer,
    Raster: MockRaster,
    PointText: MockPointText,
    Point: MockPoint,
    Size: MockSize,
    Color: MockColor,
    Segment: MockSegment,
    Tool: MockTool,
    project: paperMockState.project
  }
}
