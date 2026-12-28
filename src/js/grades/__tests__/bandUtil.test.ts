import { getScoreForSort, GradeScales } from '@openbeta/sandbag'
import {
  BAND_BY_INDEX,
  freeScoreToBandIndex,
  getBandIndex,
  vScoreToBandIndex
} from '../bandUtil'

describe('grade band utilities', () => {
  it.each([
    [0, 0],
    [53.9, 0],
    [54, 1],
    [67.4, 1],
    [67.5, 2],
    [82.4, 2],
    [82.5, 3],
    [100, 3]
  ])('freeScoreToBandIndex(%p) -> %p', (score, expected) => {
    expect(freeScoreToBandIndex(score)).toBe(expected)
  })

  it.each([
    [0, 0],
    [49.9, 0],
    [50, 1],
    [59.9, 1],
    [60, 1],
    [71.9, 1],
    [72, 3]
  ])('vScoreToBandIndex(%p) -> %p', (score, expected) => {
    expect(vScoreToBandIndex(score)).toBe(expected)
  })

  it('delegates to the correct scale based on grade type', () => {
    expect(getBandIndex('5.6')).toBe(
      freeScoreToBandIndex(getScoreForSort('5.6', GradeScales.YDS))
    )
    expect(getBandIndex('V3')).toBe(
      vScoreToBandIndex(getScoreForSort('V3', GradeScales.VSCALE))
    )
  })

  it('maps band names by index', () => {
    expect(BAND_BY_INDEX).toEqual(['beginner', 'intermediate', 'advanced', 'expert'])
  })
})
