import { ClimbDisciplineRecord, GradeValuesType } from '../../types'
import { EditableClimbType } from '../../../components/crag/cragSummary'
import Grade, { GradeContexts, GradeHelper, gradeContextToGradeScales } from '../Grade'

function valuesFor (
  context: GradeContexts,
  discipline: keyof ClimbDisciplineRecord,
  grade: string
): GradeValuesType {
  const scale = gradeContextToGradeScales[context]?.[discipline]
  return { [scale as string]: grade } as unknown as GradeValuesType
}

const emptyValues: GradeValuesType = {}

interface ValidationRulesShape {
  validate?: {
    isValidGrade?: (userInput: string) => string | undefined
  }
}

describe('Grade', () => {
  let consoleWarnSpy: jest.SpyInstance

  beforeEach(() => {
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleWarnSpy.mockRestore()
  })

  it('throws when grade context is missing', () => {
    expect(() => new Grade(
      null as unknown as GradeContexts,
      emptyValues,
      {},
      false
    )).toThrow('Missing grade context')
  })

  it('formats boulder, YDS and ice grades', () => {
    const boulder = new Grade(
      GradeContexts.US,
      valuesFor(GradeContexts.US, 'bouldering', 'V3'),
      { bouldering: true },
      true
    )
    expect(boulder.isBouldering()).toBe(true)
    expect(boulder.toString()).toBe('V3')
    expect(boulder.boulderingScaleName).toBeTruthy()

    const sport = new Grade(
      GradeContexts.US,
      valuesFor(GradeContexts.US, 'sport', '5.10a'),
      { sport: true },
      false
    )
    expect(sport.isYDS()).toBe(true)
    expect(sport.isBouldering()).toBe(false)
    expect(sport.isIce()).toBe(false)
    expect(sport.toString()).toBe('5.10a')
    expect(sport.routeScaleName).toBeTruthy()

    const ice = new Grade(
      GradeContexts.US,
      valuesFor(GradeContexts.US, 'ice', 'WI4'),
      { ice: true },
      false
    )
    expect(ice.isIce()).toBe(true)
    expect(ice.toString()).toBe('WI4')

    const unknown = new Grade(
      GradeContexts.US,
      emptyValues,
      {},
      false
    )
    expect(unknown.toString()).toBeUndefined()
  })

  it('validates boulder grades via boulder validation rules', () => {
    const grade = new Grade(
      GradeContexts.US,
      emptyValues,
      {},
      true
    )
    const rules = (grade as unknown as { boulderingValidationRules: ValidationRulesShape })
      .boulderingValidationRules
    const isValid = rules.validate?.isValidGrade

    expect(isValid?.('')).toBeUndefined()
    expect(isValid?.('V3')).toBeUndefined()
    expect(isValid?.('not-a-grade')).toBe('Invalid grade')
  })

  it('validates sport/trad grades via discipline validation rules', () => {
    const grade = new Grade(
      GradeContexts.US,
      emptyValues,
      { sport: true },
      false
    )
    const getRules = (grade as unknown as {
      getSportTradValidationRules: (discipline?: 'sport' | 'trad' | 'tr') => ValidationRulesShape
    }).getSportTradValidationRules.bind(grade)
    const sportRules = getRules('sport')
    const tradRules = getRules()

    expect(sportRules.validate?.isValidGrade?.('')).toBeUndefined()
    expect(sportRules.validate?.isValidGrade?.('5.10a')).toBeUndefined()
    expect(sportRules.validate?.isValidGrade?.('not-a-grade')).toBe('Invalid grade')
    expect(tradRules.validate?.isValidGrade?.('5.10a')).toBeUndefined()
  })
})

describe('GradeHelper', () => {
  let consoleWarnSpy: jest.SpyInstance

  beforeEach(() => {
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleWarnSpy.mockRestore()
  })

  it('validates grades for the selected discipline and context', () => {
    const helper = new GradeHelper(GradeContexts.US, false)

    expect(helper.validate('5.10a', 'sport')).toBeUndefined()
    expect(helper.validate('5.10a', 'trad')).toBeUndefined()
    expect(helper.validate('not-a-grade', 'sport')).toBe('Invalid grade')
    expect(helper.validate('')).toBe('Invalid grade')
  })

  it('validates boulder grades when configured as a boulder helper', () => {
    const helper = new GradeHelper(GradeContexts.US, true)

    expect(helper.validate('V3')).toBeUndefined()
    expect(helper.validate('not-a-grade')).toBe('Invalid grade')
  })

  it('validates bulk climb lists based on errors', () => {
    const helper = new GradeHelper(GradeContexts.US, false)
    const validate = (helper as unknown as {
      getBulkValidationRules: () => {
        validate: (list: EditableClimbType[]) => unknown
      }
    }).getBulkValidationRules().validate

    const valid = [{ errors: { gradeStr: undefined, disciplines: undefined } }] as unknown as EditableClimbType[]
    const invalid = [{ errors: { gradeStr: 'Invalid grade' } }] as unknown as EditableClimbType[]

    expect(validate(valid)).toBeUndefined()
    expect(validate(invalid)).toBe('Format error')
  })
})
