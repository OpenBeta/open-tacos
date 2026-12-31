import { render, screen, within } from '@testing-library/react'
import GradeDistribution, {
  getAreaGradeDistribution,
  MIN_CLIMBS_FOR_GRADE_DISTRIBUTION
} from '../gradeDistribution'
import type { CountByDisciplineType, CountByGroupType } from '../../../js/types'

jest.mock('../../crag/mediumHistogram', () => ({
  __esModule: true,
  default: ({ data, columnLabels }: { data: number[], columnLabels: string[] }) => (
    <div data-testid='medium-histogram'>{`${columnLabels.join(',')}|${data.join(',')}`}</div>
  )
}))

const YDS_LABELS = ['<5.6', '5.7', '5.8', '5.9', '5.10', '5.11', '5.12', '5.13', '>5.14']
const VSCALE_LABELS = ['<V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10', 'V11', 'V12', '>V13']

const gradeList = (entries: Array<[string, number]>): CountByGroupType[] =>
  entries.map(([label, count]) => ({ label, count }))

const makeDiscipline = ({
  sport = 0,
  trad = 0,
  tr = 0,
  boulder = 0,
  aid = 0
}: { sport?: number, trad?: number, tr?: number, boulder?: number, aid?: number } = {}): CountByDisciplineType => ({
  sport: { total: sport },
  trad: { total: trad },
  tr: { total: tr },
  boulder: { total: boulder },
  aid: { total: aid }
} as unknown as CountByDisciplineType)

describe('getAreaGradeDistribution', () => {
  it('uses a minimum of 10 climbs per discipline', () => {
    expect(MIN_CLIMBS_FOR_GRADE_DISTRIBUTION).toBe(10)
  })

  it('shows YDS only once sport, trad and top-rope climbs reach 10', () => {
    const byGrade = gradeList([['5.10a', 6], ['5.11a', 4]])
    expect(getAreaGradeDistribution(byGrade, makeDiscipline({ sport: 8, trad: 1 })).yds).toBeNull()
    expect(getAreaGradeDistribution(byGrade, makeDiscipline({ sport: 8, tr: 1 })).yds).toBeNull()

    const distribution = getAreaGradeDistribution(byGrade, makeDiscipline({ sport: 3, trad: 3, tr: 4 }))
    expect(distribution.yds).toEqual({
      labels: YDS_LABELS,
      counts: [0, 0, 0, 0, 6, 4, 0, 0, 0],
      climbCount: 10
    })
    expect(distribution.vScale).toBeNull()
  })

  it('shows V-scale only once bouldering climbs reach 10', () => {
    const byGrade = gradeList([['V2', 4], ['V5', 6]])
    expect(getAreaGradeDistribution(byGrade, makeDiscipline({ boulder: 9 })).vScale).toBeNull()

    const distribution = getAreaGradeDistribution(
      byGrade,
      makeDiscipline({ boulder: 10, sport: 20, trad: 20, tr: 20 })
    )
    expect(distribution.vScale).toEqual({
      labels: VSCALE_LABELS,
      counts: [0, 4, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0],
      climbCount: 10
    })
    expect(distribution.yds).toBeNull()
  })

  it('shows each scale independently when only one discipline is eligible', () => {
    const ydsOnly = getAreaGradeDistribution(
      gradeList([['5.10a', 10], ['V3', 5]]),
      makeDiscipline({ sport: 10, boulder: 9 })
    )
    expect(ydsOnly.yds).not.toBeNull()
    expect(ydsOnly.vScale).toBeNull()

    const vScaleOnly = getAreaGradeDistribution(
      gradeList([['5.10a', 5], ['V3', 10]]),
      makeDiscipline({ sport: 9, boulder: 10 })
    )
    expect(vScaleOnly.yds).toBeNull()
    expect(vScaleOnly.vScale).not.toBeNull()
  })

  it('shows both scales when both disciplines reach the threshold', () => {
    const distribution = getAreaGradeDistribution(
      gradeList([['5.10a', 6], ['5.11a', 4], ['V3', 7], ['V4', 3]]),
      makeDiscipline({ sport: 10, boulder: 10 })
    )
    expect(distribution.yds?.counts[4]).toBe(6)
    expect(distribution.yds?.counts[5]).toBe(4)
    expect(distribution.vScale?.counts[2]).toBe(7)
    expect(distribution.vScale?.counts[3]).toBe(3)
  })

  it('ignores other grade systems, malformed entries and non-positive counts', () => {
    const byGrade = [
      null,
      ...gradeList([
        ['5.10a', 4],
        ['V3', 5],
        ['6a', 20],
        ['6A', 20],
        ['UIAA VII+', 20],
        ['A2', 20],
        ['WI4', 20],
        ['5.17z', 20],
        ['not-a-grade', 20],
        ['5.11a', 0],
        ['5.12a', -3],
        ['5.13a', Number.NaN],
        ['5.14a', Number.POSITIVE_INFINITY]
      ])
    ] as unknown as CountByGroupType[]

    const distribution = getAreaGradeDistribution(byGrade, makeDiscipline({ sport: 10, boulder: 10 }))
    expect(distribution.yds?.counts).toEqual([0, 0, 0, 0, 4, 0, 0, 0, 0])
    expect(distribution.vScale?.counts).toEqual([0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  })

  it('groups YDS grades into the mobile grade buckets', () => {
    const distribution = getAreaGradeDistribution(
      gradeList([
        ['5.0', 1],
        ['5.6', 2],
        ['5.7', 3],
        ['5.9+', 4],
        ['5.10a', 5],
        ['5.10d', 6],
        ['5.11+', 7],
        ['5.12b', 8],
        ['5.13-', 9],
        ['5.14a', 10],
        ['5.16a', 11]
      ]),
      makeDiscipline({ sport: 70 })
    )
    expect(distribution.yds?.labels).toEqual(YDS_LABELS)
    expect(distribution.yds?.counts).toEqual([3, 3, 0, 4, 11, 7, 8, 9, 21])
  })

  it('groups V-scale grades into the mobile grade buckets', () => {
    const distribution = getAreaGradeDistribution(
      gradeList([
        ['VB', 1],
        ['V0', 2],
        ['V1', 3],
        ['V2', 4],
        ['V5-6', 5],
        ['V7+', 6],
        ['V12', 7],
        ['V13', 8],
        ['V17', 9]
      ]),
      makeDiscipline({ boulder: 45 })
    )
    expect(distribution.vScale?.labels).toEqual(VSCALE_LABELS)
    expect(distribution.vScale?.counts).toEqual([6, 4, 0, 0, 5, 0, 6, 0, 0, 0, 0, 7, 17])
  })

  it('handles missing data and falls back to graded counts when discipline totals are missing', () => {
    expect(getAreaGradeDistribution(undefined, undefined)).toEqual({ yds: null, vScale: null })
    expect(getAreaGradeDistribution([], undefined)).toEqual({ yds: null, vScale: null })
    expect(getAreaGradeDistribution(null, makeDiscipline({ sport: 50, boulder: 50 }))).toEqual({ yds: null, vScale: null })

    const nineEach = gradeList([['5.10a', 9], ['V3', 9]])
    expect(getAreaGradeDistribution(nineEach, undefined)).toEqual({ yds: null, vScale: null })

    const tenEach = gradeList([['5.10a', 10], ['V3', 10]])
    const fallback = getAreaGradeDistribution(tenEach, undefined)
    expect(fallback.yds?.climbCount).toBe(10)
    expect(fallback.vScale?.climbCount).toBe(10)

    const emptyDisciplineTotals: CountByDisciplineType = {}
    const emptyDiscipline = getAreaGradeDistribution(tenEach, emptyDisciplineTotals)
    expect(emptyDiscipline.yds?.climbCount).toBe(10)
    expect(emptyDiscipline.vScale?.climbCount).toBe(10)

    const allZero = getAreaGradeDistribution(tenEach, makeDiscipline())
    expect(allZero.yds).toBeNull()
    expect(allZero.vScale).toBeNull()
  })
})

describe('GradeDistribution', () => {
  it('renders nothing without usable aggregate data', () => {
    const { container, rerender } = render(<GradeDistribution />)
    expect(container).toBeEmptyDOMElement()

    rerender(
      <GradeDistribution
        byGrade={gradeList([['6a', 20], ['V?', 20]])}
        byDiscipline={makeDiscipline({ sport: 20, boulder: 20 })}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing below the climb thresholds', () => {
    const { container } = render(
      <GradeDistribution
        byGrade={gradeList([['5.10a', 9], ['V3', 9]])}
        byDiscipline={makeDiscipline({ sport: 9, boulder: 9 })}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders the YDS chart and an accessible grade table', () => {
    render(
      <GradeDistribution
        byGrade={gradeList([['5.10a', 6], ['5.11a', 4], ['V3', 9]])}
        byDiscipline={makeDiscipline({ sport: 10, boulder: 9 })}
      />
    )

    expect(screen.getByRole('region', { name: 'Grade distribution' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Grade distribution' })).toBeInTheDocument()

    const figure = screen.getByRole('figure', { name: 'YDS grade distribution, 10 routes' })
    const chart = within(figure).getByTestId('medium-histogram')
    expect(chart).toHaveTextContent(`${YDS_LABELS.join(',')}|0,0,0,0,6,4,0,0,0`)
    expect(chart.closest('[aria-hidden="true"]')).not.toBeNull()

    const table = within(figure).getByRole('table', { name: 'YDS grade distribution' })
    expect(within(table).getAllByRole('row')).toHaveLength(3)
    expect(within(table).getByRole('row', { name: /5\.10.*6/ })).toBeInTheDocument()
    expect(within(table).getByRole('row', { name: /5\.11.*4/ })).toBeInTheDocument()
    expect(screen.queryByRole('figure', { name: /V-scale/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'V-scale grade distribution' })).not.toBeInTheDocument()
  })

  it('renders only V-scale when only bouldering meets the threshold', () => {
    render(
      <GradeDistribution
        byGrade={gradeList([['5.10a', 5], ['V2', 4], ['V4', 6]])}
        byDiscipline={makeDiscipline({ sport: 9, boulder: 10 })}
      />
    )

    const figure = screen.getByRole('figure', { name: 'V-scale grade distribution, 10 boulders' })
    expect(within(figure).getByTestId('medium-histogram')).toHaveTextContent(
      `${VSCALE_LABELS.join(',')}|0,4,0,6,0,0,0,0,0,0,0,0,0`
    )
    const table = within(figure).getByRole('table', { name: 'V-scale grade distribution' })
    expect(within(table).getByRole('row', { name: /V2.*4/ })).toBeInTheDocument()
    expect(within(table).getByRole('row', { name: /V4.*6/ })).toBeInTheDocument()
    expect(screen.queryByRole('figure', { name: /YDS/ })).not.toBeInTheDocument()
  })

  it('renders both charts when both thresholds are met', () => {
    render(
      <GradeDistribution
        byGrade={gradeList([['5.10a', 10], ['V4', 10]])}
        byDiscipline={makeDiscipline({ sport: 10, boulder: 10 })}
      />
    )

    expect(screen.getByRole('figure', { name: 'YDS grade distribution, 10 routes' })).toBeInTheDocument()
    expect(screen.getByRole('figure', { name: 'V-scale grade distribution, 10 boulders' })).toBeInTheDocument()
    expect(screen.getAllByRole('table')).toHaveLength(2)
    expect(screen.getAllByTestId('medium-histogram')).toHaveLength(2)
  })
})
