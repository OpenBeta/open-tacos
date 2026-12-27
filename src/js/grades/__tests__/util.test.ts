import { getScale } from '@openbeta/sandbag'
import { ClimbDisciplineRecord, GradeValuesType } from '../../types'
import { GradeContexts, gradeContextToGradeScales } from '../Grade'
import {
  codesToDisciplines,
  defaultDisciplines,
  disciplineTypeToDisplay,
  disciplinesToCodes,
  gradesToString
} from '../util'

describe('grade display and discipline utilities', () => {
  it('converts discipline records to display names and codes', () => {
    const disciplines = {
      sport: true,
      trad: false,
      bouldering: true,
      tr: true,
      __typename: 'ClimbDiscipline'
    } as unknown as ClimbDisciplineRecord

    expect(disciplineTypeToDisplay(disciplines)).toEqual(['Sport', 'Bouldering', 'Tr'])
    expect(disciplinesToCodes(disciplines)).toEqual(['S', 'B', 'TR'])
  })

  it('converts discipline codes to a record and reports invalid codes', () => {
    expect(codesToDisciplines('T S A')).toEqual([
      { trad: true, sport: true, aid: true },
      false
    ])
    expect(codesToDisciplines('TR B X')).toEqual([
      { tr: true, bouldering: true },
      true
    ])
    expect(codesToDisciplines('')).toEqual([{}, true])
  })

  it('returns all default disciplines set to false', () => {
    expect(defaultDisciplines()).toEqual({
      deepwatersolo: false,
      sport: false,
      trad: false,
      bouldering: false,
      aid: false,
      ice: false,
      alpine: false,
      mixed: false,
      tr: false,
      snow: false
    })
  })

  it('renders grades that exist for the context scale', () => {
    const scaleId = gradeContextToGradeScales[GradeContexts.US]?.sport
    const scaleName = scaleId != null ? getScale(scaleId)?.name : undefined
    expect(scaleName).toBeTruthy()

    const grades = { [scaleName as string]: '5.10a' } as unknown as GradeValuesType
    const disciplines = { sport: true, trad: false } as unknown as ClimbDisciplineRecord

    expect(gradesToString(grades, disciplines, GradeContexts.US)).toBe('5.10a')
  })

  it('renders grades for new and partial contexts', () => {
    const sportDisciplines = { ...defaultDisciplines(), sport: true }
    const boulderDisciplines = { ...defaultDisciplines(), bouldering: true }
    const tradDisciplines = { ...defaultDisciplines(), trad: true }

    expect(gradesToString({ brazilian_crux: 'V' }, sportDisciplines, GradeContexts.BRZ)).toBe('V')
    expect(gradesToString({ norwegian: '7-' }, sportDisciplines, GradeContexts.NWG)).toBe('7-')
    expect(gradesToString({ font: '6a' }, boulderDisciplines, GradeContexts.UK)).toBe('6a')
    expect(gradesToString({ yds: '5.10a' }, tradDisciplines, GradeContexts.UK)).toBe('')
  })

  it('returns an empty string for missing grades or unknown contexts', () => {
    const disciplines = { sport: true } as unknown as ClimbDisciplineRecord

    expect(gradesToString(null as unknown as GradeValuesType, disciplines, GradeContexts.US)).toBe('')
    const emptyGrades: GradeValuesType = {}
    expect(gradesToString(emptyGrades, disciplines, 'UNKNOWN' as GradeContexts)).toBe('')
  })
})
