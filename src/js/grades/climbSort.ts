import { getScoreForSort, GradeScales, GradeScalesTypes } from '@openbeta/sandbag'

import { ClimbType } from '../types'
import { climbLeftRightIndexComparator, decodeHtmlEntities, removeTypenameFromDisciplines } from '../utils'
import Grade, { GradeContexts } from './Grade'

export type ClimbSortBy = 'leftToRight' | 'name' | 'grade'

/** Scores are only comparable within a group, so climbs are ordered by group first. */
enum GradeGroup { ROUTE, BOULDER, ICE, UNKNOWN }

interface GradeSortKey { group: GradeGroup, score: number }

const UNKNOWN_GRADE: GradeSortKey = { group: GradeGroup.UNKNOWN, score: 0 }

/** Sandbag accepts upper case variants of these grades, but only scores lowercase ones. */
const LOWERCASE_SCALES: GradeScalesTypes[] = [
  GradeScales.YDS,
  GradeScales.FONT,
  GradeScales.FRENCH
]

/**
 * Score the same grade that `Grade.toString()` displays.
 */
const getGradeSortKey = (climb: ClimbType, gradeContext: GradeContexts, isBoulder: boolean): GradeSortKey => {
  const grade = new Grade(gradeContext, climb.grades, removeTypenameFromDisciplines(climb.type), isBoulder)
  const gradeStr = grade.toString()
  if (gradeStr == null || gradeStr === '') return UNKNOWN_GRADE

  let group = GradeGroup.ICE
  let scale: GradeScalesTypes | undefined = grade.gradescales.ice
  if (grade.isBouldering()) {
    group = GradeGroup.BOULDER
    scale = grade.gradescales.bouldering
  } else if (grade.isYDS()) {
    group = GradeGroup.ROUTE
    scale = grade.gradescales.sport
  }
  if (scale == null) return UNKNOWN_GRADE

  const gradeForScoring = LOWERCASE_SCALES.includes(scale) ? gradeStr.toLowerCase() : gradeStr

  let score: number
  try {
    score = getScoreForSort(gradeForScoring, scale)
  } catch {
    // Sandbag throws for some out-of-range grades (e.g. V22+, 5.16a/b).
    return UNKNOWN_GRADE
  }

  // Sandbag returns -1 or 0 for grades it can't score. Every valid grade is above 0.
  return score > 0 ? { group, score } : UNKNOWN_GRADE
}

/**
 * Return a sorted copy of climbs. Ties are kept in left-to-right order.
 * - name: A to Z
 * - grade: easiest first, grouped by routes, boulders, ice, then missing or unknown grades
 */
export const sortClimbs = (climbs: ClimbType[], sortBy: ClimbSortBy, gradeContext: GradeContexts, isBoulder: boolean): ClimbType[] => {
  const leftToRight = [...climbs].sort(climbLeftRightIndexComparator)

  switch (sortBy) {
    case 'name':
      return leftToRight.sort((a, b) =>
        decodeHtmlEntities(a.name).localeCompare(decodeHtmlEntities(b.name), undefined, { numeric: true, sensitivity: 'base' }))
    case 'grade':
      return leftToRight
        .map(climb => ({ climb, key: getGradeSortKey(climb, gradeContext, isBoulder) }))
        .sort(({ key: a }, { key: b }) => a.group === b.group ? a.score - b.score : a.group - b.group)
        .map(({ climb }) => climb)
    default:
      return leftToRight
  }
}
