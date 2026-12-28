import { ClimbType } from '../../types'
import { GradeContexts } from '../Grade'
import { ClimbSortBy, sortClimbs } from '../climbSort'

let nextIndex = 0

/** Climbs are positioned left to right in the order they're created. */
function makeClimb (name: string, grades: any = {}, type: any = { sport: true }, leftRightIndex = nextIndex++): ClimbType {
  return { id: name, name, grades, type, metadata: { leftRightIndex } } as any
}

const yds = (grade: string, type?: any): ClimbType => makeClimb(grade, { yds: grade }, type)

const sortedNames = (climbs: ClimbType[], sortBy: ClimbSortBy, context = GradeContexts.US, isBoulder = false): string[] =>
  sortClimbs(climbs, sortBy, context, isBoulder).map(({ name }) => name)

describe('sortClimbs', () => {
  beforeEach(() => {
    nextIndex = 0
    // sandbag warns about every grade it can't parse
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it.each<ClimbSortBy>(['leftToRight', 'name', 'grade'])('returns a new array without modifying the original when sorting by %s', (sortBy) => {
    const climbs = Object.freeze([
      makeClimb('B', { yds: '5.10a' }, { sport: true }, 1),
      makeClimb('C', { yds: '5.9' }, { sport: true }, 2),
      makeClimb('A', { yds: '5.8' }, { sport: true }, 0)
    ]) as ClimbType[]

    const sorted = sortClimbs(climbs, sortBy, GradeContexts.US, false)

    expect(sorted).not.toBe(climbs)
    expect(climbs.map(({ name }) => name)).toEqual(['B', 'C', 'A'])
  })

  it.each<ClimbSortBy>(['leftToRight', 'name', 'grade'])('handles an empty area when sorting by %s', (sortBy) => {
    expect(sortClimbs([], sortBy, GradeContexts.US, false)).toEqual([])
  })

  it('sorts from left to right', () => {
    const climbs = [
      makeClimb('Right', {}, {}, 2),
      makeClimb('Left', {}, {}, 0),
      makeClimb('Middle', {}, {}, 1)
    ]
    expect(sortedNames(climbs, 'leftToRight')).toEqual(['Left', 'Middle', 'Right'])
  })

  describe('by name', () => {
    it('ignores case and orders numbers by value', () => {
      const climbs = ['route 10', 'Zebra', 'apple', 'Route 2', 'Banana'].map(name => makeClimb(name))
      expect(sortedNames(climbs, 'name')).toEqual(['apple', 'Banana', 'Route 2', 'route 10', 'Zebra'])
    })

    it('compares names as displayed, with HTML entities decoded', () => {
      const climbs = ['Zebra', '&#66;anana', 'Apple'].map(name => makeClimb(name)) // &#66; is B
      expect(sortedNames(climbs, 'name')).toEqual(['Apple', '&#66;anana', 'Zebra'])
    })

    it('keeps climbs with the same name in left-to-right order', () => {
      const right = { ...makeClimb('Unnamed', {}, {}, 1), id: 'right' }
      const left = { ...makeClimb('Unnamed', {}, {}, 0), id: 'left' }
      expect(sortClimbs([right, left], 'name', GradeContexts.US, false).map(({ id }) => id)).toEqual(['left', 'right'])
    })
  })

  describe('by grade', () => {
    it('orders YDS grades by difficulty rather than as text', () => {
      const climbs = ['5.10a', '5.9', '5.12d', '5.10d', '5.7'].map(grade => yds(grade))
      expect(sortedNames(climbs, 'grade')).toEqual(['5.7', '5.9', '5.10a', '5.10d', '5.12d'])
    })

    it('orders V-scale grades by difficulty in a bouldering area', () => {
      const climbs = ['V10', 'V2', 'VB', 'V0'].map(grade => makeClimb(grade, { vscale: grade }, {}))
      expect(sortedNames(climbs, 'grade', GradeContexts.US, true)).toEqual(['VB', 'V0', 'V2', 'V10'])
    })

    it.each([
      ['Font', 'font', { bouldering: true }],
      ['French', 'french', { sport: true }]
    ])('scores upper and lower case %s grades the same way', (_, scale, type) => {
      const climbs = ['7A', '6b', '6A+', '6a'].map(grade => makeClimb(grade, { [scale]: grade }, type))
      expect(sortedNames(climbs, 'grade', GradeContexts.FR)).toEqual(['6a', '6A+', '6b', '7A'])
    })

    it('scores upper and lower case YDS grades the same way', () => {
      const climbs = [
        makeClimb('Upper', { yds: '5.10A' }),
        makeClimb('Lower', { yds: '5.9' }),
        makeClimb('Upper range', { yds: '5.10A/B' })
      ]
      expect(sortedNames(climbs, 'grade')).toEqual(['Lower', 'Upper', 'Upper range'])
    })

    it('puts grades that throw in Sandbag last without failing the sort', () => {
      const climbs = [
        makeClimb('V22+', { vscale: 'V22+' }, { bouldering: true }, 0),
        makeClimb('V23-', { vscale: 'V23-' }, { bouldering: true }, 1),
        makeClimb('V2', { vscale: 'V2' }, { bouldering: true }, 2),
        makeClimb('5.16a/b', { yds: '5.16a/b' }, { sport: true }, 3),
        makeClimb('5.10a', { yds: '5.10a' }, { sport: true }, 4)
      ]
      expect(sortedNames(climbs, 'grade')).toEqual(['5.10a', 'V2', 'V22+', 'V23-', '5.16a/b'])
    })

    it('uses the grade scale of the area context', () => {
      const climbs = [
        makeClimb('Harder', { ewbank: '22', yds: '5.1' }),
        makeClimb('Easier', { ewbank: '9', yds: '5.14a' })
      ]
      expect(sortedNames(climbs, 'grade', GradeContexts.AU)).toEqual(['Easier', 'Harder'])
    })

    it('puts missing and unknown grades last, in left-to-right order', () => {
      const climbs = [
        makeClimb('Null grades', null),
        makeClimb('Project', { yds: 'project' }),
        makeClimb('Hard', { yds: '5.13a' }),
        makeClimb('Empty grade', { yds: '' }),
        makeClimb('No discipline', { yds: '5.6' }, {}),
        makeClimb('Easy', { yds: '5.5' })
      ]
      expect(sortedNames(climbs, 'grade')).toEqual(['Easy', 'Hard', 'Null grades', 'Project', 'Empty grade', 'No discipline'])
    })

    it('puts grades that sandbag scores as 0 last', () => {
      const climbs = [
        makeClimb('Unscored', { uiaa: '7/7+' }),
        makeClimb('Easy', { uiaa: '3' })
      ]
      expect(sortedNames(climbs, 'grade', GradeContexts.UIAA)).toEqual(['Easy', 'Unscored'])
    })

    it('groups mixed climb types into routes, boulders, ice, then ungraded', () => {
      const climbs = [
        makeClimb('Ungraded', {}),
        makeClimb('WI3', { wi: 'WI3' }, { ice: true }),
        makeClimb('V0', { vscale: 'V0' }, { bouldering: true }),
        yds('5.12a', { trad: true }),
        makeClimb('WI2', { wi: 'WI2' }, { ice: true }),
        yds('5.6', { tr: true }),
        makeClimb('VB', { vscale: 'VB' }, { bouldering: true })
      ]
      expect(sortedNames(climbs, 'grade')).toEqual(['5.6', '5.12a', 'VB', 'V0', 'WI2', 'WI3', 'Ungraded'])
    })

    it('keeps climbs with the same grade in left-to-right order', () => {
      const climbs = [
        makeClimb('Right', { yds: '5.9' }, { sport: true }, 2),
        makeClimb('Left', { yds: '5.9' }, { trad: true }, 0),
        makeClimb('Middle', { yds: '5.9' }, { sport: true }, 1)
      ]
      expect(sortedNames(climbs, 'grade')).toEqual(['Left', 'Middle', 'Right'])
    })
  })
})
