'use client'

import { getScale } from '@openbeta/sandbag'
import MediumHistogram from '../crag/mediumHistogram'
import { CountByDisciplineType, CountByGroupType } from '@/js/types'

import type { JSX } from 'react'

/** Mirrors the mobile app: a discipline needs at least this many climbs before its graph is shown. */
export const MIN_CLIMBS_FOR_GRADE_DISTRIBUTION = 10

/** Grade buckets mirror the mobile app and are ordered low to high for the chart. */
const YDS_BUCKETS = ['<5.6', '5.7', '5.8', '5.9', '5.10', '5.11', '5.12', '5.13', '>5.14']
const VSCALE_BUCKETS = ['<V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10', 'V11', 'V12', '>V13']

const ydsScale = getScale('yds')
const vScale = getScale('vscale')

export interface GradeDistributionSeries {
  labels: string[]
  counts: number[]
  /** Climb total for the discipline, used for the threshold and the caption. */
  climbCount: number
}

export interface AreaGradeDistribution {
  yds: GradeDistributionSeries | null
  vScale: GradeDistributionSeries | null
}

const getYdsBucketIndex = (label: string): number => {
  const match = label.match(/^5\.(\d{1,2})/i)
  if (match == null) return -1
  const minor = Number(match[1])
  if (minor <= 6) return 0
  if (minor >= 14) return YDS_BUCKETS.length - 1
  return minor - 6
}

const getVScaleBucketIndex = (label: string): number => {
  const match = label.match(/^V(?:B|(\d{1,2}))/i)
  if (match == null) return -1
  const grade = match[1] == null ? 0 : Number(match[1])
  if (grade <= 1) return 0
  if (grade >= 13) return VSCALE_BUCKETS.length - 1
  return grade - 1
}

const bucketize = (
  byGrade: CountByGroupType[] | null | undefined,
  scale: ReturnType<typeof getScale>,
  getBucketIndex: (label: string) => number,
  bucketCount: number
): number[] => {
  const counts = Array<number>(bucketCount).fill(0)
  if (!Array.isArray(byGrade) || scale == null) return counts

  byGrade.forEach(entry => {
    const label = entry?.label
    const count = entry?.count
    if (typeof label !== 'string' || typeof count !== 'number' || !Number.isFinite(count) || count <= 0) return
    if (!scale.isType(label)) return
    const bucketIndex = getBucketIndex(label)
    if (bucketIndex < 0 || bucketIndex >= counts.length) return
    counts[bucketIndex] += count
  })

  return counts
}

const toClimbCount = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null

/** Sum the discipline totals without letting a missing field hide a valid zero. */
const getDisciplineCount = (
  byDiscipline: CountByDisciplineType | null | undefined,
  disciplines: Array<'sport' | 'trad' | 'tr' | 'boulder'>
): number | null => {
  if (byDiscipline == null) return null
  const totals = disciplines.map(discipline => toClimbCount(byDiscipline[discipline]?.total))
  if (totals.every(total => total == null)) return null
  return totals.reduce<number>((sum, total) => sum + (total ?? 0), 0)
}

/**
 * Build the YDS and V-scale distributions from an area's aggregate grade query.
 * Thresholds use the same discipline counts as mobile (sport + trad + tr, boulder).
 * Grades from other systems and unparseable entries are ignored; if a discipline
 * total is missing, the number of graded climbs is used instead.
 */
export const getAreaGradeDistribution = (
  byGrade: CountByGroupType[] | null | undefined,
  byDiscipline: CountByDisciplineType | null | undefined
): AreaGradeDistribution => {
  const ydsCounts = bucketize(byGrade, ydsScale, getYdsBucketIndex, YDS_BUCKETS.length)
  const vScaleCounts = bucketize(byGrade, vScale, getVScaleBucketIndex, VSCALE_BUCKETS.length)
  const ydsGraded = ydsCounts.reduce((sum, count) => sum + count, 0)
  const vScaleGraded = vScaleCounts.reduce((sum, count) => sum + count, 0)
  const ydsClimbCount = getDisciplineCount(byDiscipline, ['sport', 'trad', 'tr']) ?? ydsGraded
  const vScaleClimbCount = getDisciplineCount(byDiscipline, ['boulder']) ?? vScaleGraded

  return {
    yds: ydsGraded > 0 && ydsClimbCount >= MIN_CLIMBS_FOR_GRADE_DISTRIBUTION
      ? { labels: [...YDS_BUCKETS], counts: ydsCounts, climbCount: ydsClimbCount }
      : null,
    vScale: vScaleGraded > 0 && vScaleClimbCount >= MIN_CLIMBS_FOR_GRADE_DISTRIBUTION
      ? { labels: [...VSCALE_BUCKETS], counts: vScaleCounts, climbCount: vScaleClimbCount }
      : null
  }
}

const GradeTable = ({ label, series }: { label: string, series: GradeDistributionSeries }): JSX.Element => (
  <table className='sr-only'>
    <caption>{label} grade distribution</caption>
    <thead>
      <tr>
        <th scope='col'>Grade</th>
        <th scope='col'>Climbs</th>
      </tr>
    </thead>
    <tbody>
      {series.labels.map((grade, index) => {
        const count = series.counts[index]
        if (count <= 0) return null
        return (
          <tr key={grade}>
            <th scope='row'>{grade}</th>
            <td>{count}</td>
          </tr>
        )
      })}
    </tbody>
  </table>
)

const GradeChart = ({ label, unit, series }: { label: string, unit: string, series: GradeDistributionSeries }): JSX.Element => (
  <figure aria-label={`${label} grade distribution, ${series.climbCount} ${unit}`} className='min-w-0'>
    <figcaption className='mb-2 text-sm font-semibold'>
      {label} <span className='font-normal text-secondary'>· {series.climbCount} {unit}</span>
    </figcaption>
    <div className='overflow-x-auto' aria-hidden='true'>
      <div className='h-28 min-w-max'>
        <MediumHistogram
          data={series.counts}
          columnLabels={series.labels}
          verticalResolution={6}
          title={`${label} grade distribution for this area`}
        />
      </div>
    </div>
    <GradeTable label={label} series={series} />
  </figure>
)

interface GradeDistributionProps {
  byGrade?: CountByGroupType[] | null
  byDiscipline?: CountByDisciplineType | null
}

/**
 * Area page grade summary. Mirrors mobile: YDS needs 10+ roped climbs and
 * V-scale needs 10+ bouldering climbs. Renders nothing until a graph has data.
 */
export default function GradeDistribution ({ byGrade, byDiscipline }: GradeDistributionProps): JSX.Element | null {
  const { yds, vScale } = getAreaGradeDistribution(byGrade, byDiscipline)
  if (yds == null && vScale == null) return null

  return (
    <section aria-label='Grade distribution' className='mt-8'>
      <h3 className='font-bold'>Grade distribution</h3>
      <div className='mt-4 flex flex-col gap-6'>
        {yds != null && <GradeChart label='YDS' unit='routes' series={yds} />}
        {vScale != null && <GradeChart label='V-scale' unit='boulders' series={vScale} />}
      </div>
    </section>
  )
}
