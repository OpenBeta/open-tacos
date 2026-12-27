import { GradeScales, getScale, GradeScalesTypes } from '@openbeta/sandbag'
import { RulesType, GradeValuesType, ClimbDisciplineRecord } from '../types'
import { EditableClimbType } from '../../components/crag/cragSummary'

export enum GradeContexts {
  /** Alaska (United States) */
  ALSK = 'ALSK',
  /** Australia */
  AU = 'AU',
  /** Brazil */
  BRZ = 'BRZ',
  FIN = 'FIN',
  FR = 'FR',
  HK = 'HK',
  NWG = 'NWG',
  POL = 'POL',
  SA = 'SA',
  /** Sweden */
  SWE = 'SWE',
  SX = 'SX',
  UIAA = 'UIAA',
  /** United Kingdom */
  UK = 'UK',
  /** United States of Ameria */
  US = 'US'
}

export type ClimbGradeContextType = Partial<Record<keyof ClimbDisciplineRecord, GradeScalesTypes>>

export type GradeContextType = Partial<Record<GradeContexts, ClimbGradeContextType>>

export const gradeContextToGradeScales: GradeContextType = {
  [GradeContexts.AU]: {
    trad: GradeScales.EWBANK,
    sport: GradeScales.EWBANK,
    bouldering: GradeScales.VSCALE,
    tr: GradeScales.EWBANK,
    deepwatersolo: GradeScales.EWBANK,
    alpine: GradeScales.YDS,
    mixed: GradeScales.YDS,
    aid: GradeScales.AID,
    snow: GradeScales.YDS, // is this the same as alpine?
    ice: GradeScales.WI
  },
  [GradeContexts.US]: {
    trad: GradeScales.YDS,
    sport: GradeScales.YDS,
    bouldering: GradeScales.VSCALE,
    tr: GradeScales.YDS,
    deepwatersolo: GradeScales.YDS,
    alpine: GradeScales.YDS,
    mixed: GradeScales.YDS,
    aid: GradeScales.AID,
    snow: GradeScales.YDS, // is this the same as alpine?
    ice: GradeScales.WI
  },
  [GradeContexts.FR]: {
    trad: GradeScales.FRENCH,
    sport: GradeScales.FRENCH,
    bouldering: GradeScales.FONT,
    tr: GradeScales.FRENCH,
    deepwatersolo: GradeScales.FRENCH,
    alpine: GradeScales.FRENCH,
    mixed: GradeScales.FRENCH,
    aid: GradeScales.AID,
    snow: GradeScales.FRENCH, // is this the same as alpine?
    ice: GradeScales.WI
  },
  [GradeContexts.SA]: {
    trad: GradeScales.FRENCH,
    sport: GradeScales.FRENCH,
    bouldering: GradeScales.FONT,
    tr: GradeScales.FRENCH,
    deepwatersolo: GradeScales.FRENCH,
    alpine: GradeScales.FRENCH,
    mixed: GradeScales.FRENCH,
    aid: GradeScales.AID,
    snow: GradeScales.FRENCH, // SA does not have a whole lot of snow
    ice: GradeScales.WI
  },
  [GradeContexts.UIAA]: {
    trad: GradeScales.UIAA,
    sport: GradeScales.UIAA,
    bouldering: GradeScales.FONT,
    tr: GradeScales.UIAA,
    deepwatersolo: GradeScales.FRENCH,
    alpine: GradeScales.UIAA,
    mixed: GradeScales.UIAA, // TODO: change to MI scale, once added
    aid: GradeScales.UIAA,
    snow: GradeScales.UIAA, // TODO: remove `snow` since it duplicates `ice`
    ice: GradeScales.WI
  },
  [GradeContexts.BRZ]: {
    trad: GradeScales.BRAZILIAN_CRUX,
    sport: GradeScales.BRAZILIAN_CRUX,
    bouldering: GradeScales.VSCALE,
    tr: GradeScales.BRAZILIAN_CRUX,
    deepwatersolo: GradeScales.BRAZILIAN_CRUX,
    alpine: GradeScales.BRAZILIAN_CRUX,
    mixed: GradeScales.BRAZILIAN_CRUX,
    aid: GradeScales.AID,
    // definitely no ice in brazil, however once this guy
    // top roped a fragile frozen waterfall with ice picks
    // and crampons:
    ice: GradeScales.WI,
    // whenever it snows in brazil, you see it in the news
    snow: GradeScales.WI
  },
  [GradeContexts.ALSK]: {
    trad: GradeScales.YDS,
    sport: GradeScales.YDS,
    bouldering: GradeScales.VSCALE,
    tr: GradeScales.YDS,
    deepwatersolo: GradeScales.YDS,
    alpine: GradeScales.YDS,
    mixed: GradeScales.YDS,
    aid: GradeScales.AID,
    snow: GradeScales.YDS,
    ice: GradeScales.WI
  },
  [GradeContexts.NWG]: {
    trad: GradeScales.NORWEGIAN,
    sport: GradeScales.NORWEGIAN,
    bouldering: GradeScales.FONT,
    tr: GradeScales.NORWEGIAN,
    deepwatersolo: GradeScales.NORWEGIAN,
    alpine: GradeScales.NORWEGIAN,
    mixed: GradeScales.NORWEGIAN,
    aid: GradeScales.AID,
    snow: GradeScales.NORWEGIAN,
    ice: GradeScales.WI
  },
  [GradeContexts.SX]: {
    trad: GradeScales.SAXON,
    sport: GradeScales.SAXON,
    bouldering: GradeScales.FONT,
    tr: GradeScales.SAXON,
    deepwatersolo: GradeScales.SAXON,
    alpine: GradeScales.SAXON,
    mixed: GradeScales.SAXON,
    aid: GradeScales.AID,
    snow: GradeScales.SAXON,
    ice: GradeScales.WI
  },
  [GradeContexts.FIN]: {
    // Finnish route grades aren't available in sandbag yet.
    bouldering: GradeScales.FONT,
    aid: GradeScales.AID,
    ice: GradeScales.WI
  },
  [GradeContexts.HK]: {
    // Hong Kong sport climbs use French grades and boulder problems use Font.
    sport: GradeScales.FRENCH,
    bouldering: GradeScales.FONT,
    tr: GradeScales.FRENCH,
    deepwatersolo: GradeScales.FRENCH,
    aid: GradeScales.AID,
    ice: GradeScales.WI
  },
  [GradeContexts.POL]: {
    // Kurtyka route grades aren't available in sandbag yet.
    bouldering: GradeScales.FONT,
    aid: GradeScales.AID,
    ice: GradeScales.WI
  },
  [GradeContexts.SWE]: {
    // Swedish route grades aren't available in sandbag yet.
    bouldering: GradeScales.FONT,
    aid: GradeScales.AID,
    ice: GradeScales.WI
  },
  [GradeContexts.UK]: {
    // British trad grades aren't available in sandbag yet. Sport and bouldering can still be added.
    sport: GradeScales.FRENCH,
    bouldering: GradeScales.FONT,
    aid: GradeScales.AID,
    ice: GradeScales.WI
  }
}

const ROUTE_DISCIPLINE_PRIORITY: Array<keyof ClimbDisciplineRecord> = [
  'tr',
  'sport',
  'trad',
  'deepwatersolo',
  'alpine',
  'snow',
  'mixed',
  'ice',
  'aid'
]

export default class Grade {
  context: GradeContexts
  values: GradeValuesType
  disciplines: Partial<ClimbDisciplineRecord>
  isBoulder: boolean
  gradescales: ClimbGradeContextType

  constructor (gradeContext: GradeContexts, values: GradeValuesType, disciplines: Partial<ClimbDisciplineRecord>, isBoulder: boolean) {
    if (gradeContext == null) throw new Error('Missing grade context')
    this.context = gradeContext
    this.values = values
    this.isBoulder = isBoulder
    this.disciplines = disciplines
    this.gradescales = gradeContextToGradeScales?.[gradeContext] ?? {}
  }

  toString (): string | undefined {
    const disciplineOrder: Array<keyof ClimbDisciplineRecord> = this.isBouldering()
      ? ['bouldering']
      : ROUTE_DISCIPLINE_PRIORITY
    for (const discipline of disciplineOrder) {
      if (discipline === 'bouldering' || this.disciplines?.[discipline] === true) {
        const grade = this.getGradeForDiscipline(discipline)
        if (grade != null) return grade
      }
    }
    return undefined
  }

  getGradeForDiscipline (discipline: keyof ClimbDisciplineRecord): string | undefined {
    const scale = this.gradescales?.[discipline]
    if (scale == null) return undefined
    return this.values?.[scale] ?? undefined
  }

  isBouldering (): boolean {
    return this.isBoulder || (this.disciplines?.bouldering ?? false)
  }

  isYDS (): boolean {
    return (this.disciplines?.sport ?? false) || (this.disciplines?.trad ?? false) || (this.disciplines?.tr ?? false) || (this.disciplines?.aid ?? false) || (this.disciplines?.deepwatersolo ?? false) || (this.disciplines?.snow ?? false)
  }

  isIce (): boolean {
    return (this.disciplines?.ice ?? false)
  }

  toStringWI (): string | undefined {
    return this.getGradeForDiscipline('ice')
  }

  toStringVScale (): string | undefined {
    return this.getGradeForDiscipline('bouldering')
  }

  toStringYDS (): string | undefined {
    return this.getGradeForDiscipline('sport')
  }

  get boulderingScaleName (): string {
    const scale = this.gradescales?.bouldering
    return scale != null ? (getScale(scale)?.name ?? '') : ''
  }

  get routeScaleName (): string {
    const discipline = ROUTE_DISCIPLINE_PRIORITY.find(d => this.disciplines?.[d] === true) ?? 'sport'
    const scale = this.gradescales?.[discipline]
    return scale != null ? (getScale(scale)?.name.toUpperCase() ?? '') : ''
  }

  get boulderingValidationRules (): RulesType {
    const scale = this.gradescales?.bouldering != null ? getScale(this.gradescales.bouldering) : undefined
    const isValidGrade = (userInput: string): string | undefined => {
      if (userInput == null || userInput === '') return undefined
      if (scale == null) return 'Grade scale not supported for this context'
      const score = scale.getScore(userInput)
      return Array.isArray(score) || score >= 0 ? undefined : 'Invalid grade'
    }
    return {
      validate: {
        isValidGrade
      }
    }
  }

  getSportTradValidationRules (discipline: 'sport' | 'trad' | 'tr' = 'trad'): RulesType {
    const scaleId = this.gradescales?.[discipline]
    const scale = scaleId != null ? getScale(scaleId) : undefined
    const isValidGrade = (userInput: string): string | undefined => {
      if (userInput == null || userInput === '') return undefined // possible to have unknown grade (Ex: route under development)
      if (scale == null) return 'Grade scale not supported for this context'
      const score = scale.getScore(userInput)
      return Array.isArray(score) || score >= 0 ? undefined : 'Invalid grade'
    }
    return {
      validate: {
        isValidGrade
      }
    }
  }
}

export class GradeHelper {
  gradeScales: ClimbGradeContextType
  isBoulder: boolean

  constructor (gradeContext: GradeContexts, isBoulder: boolean) {
    this.gradeScales = gradeContextToGradeScales?.[gradeContext] ?? {}
    this.isBoulder = isBoulder
  }

  getBulkValidationRules (): RulesType {
    return {
      validate: (list: EditableClimbType[]): any => {
        const z = list.every(({ errors }) => Object.values(errors ?? {}).filter(v => v != null).length === 0)
        return z ? undefined : 'Format error'
      }
    }
  }

  getValidationRules (discipline?: 'bouldering' | 'sport' | 'trad' | 'tr'): RulesType {
    const isValidGrade = (userInput: string): string | undefined => {
      if (userInput == null || userInput === '') return 'Missing grade'
      const _d = discipline ?? (this.isBoulder ? 'bouldering' : 'trad')
      const scaleId = this.gradeScales?.[_d]
      if (scaleId == null) return 'Grade scale not supported for this context'
      const score = getScale(scaleId)?.getScore(userInput) ?? -1
      return Array.isArray(score) || score >= 0 ? undefined : 'Invalid grade'
    }
    return {
      validate: {
        isValidGrade
      }
    }
  }

  validate (gradeStr: string, discipline?: 'bouldering' | 'sport' | 'trad' | 'tr'): string | undefined {
    const rules = this.getValidationRules(discipline).validate
    if (rules == null) return undefined
    // @ts-expect-error
    // const valid = Object.keys(rules).every(fn => rules[fn].call(gradeStr))
    const error = rules.isValidGrade(gradeStr)
    return error == null ? undefined : 'Invalid grade'
  }
}
