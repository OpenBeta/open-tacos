import { useAreaSeo, useClimbSeo, useUserProfileSeo } from '../index'
import { AreaType, Climb, MediaWithTags, SafetyType } from '../../../types'
import { GradeContexts, gradeContextToGradeScales } from '../../../grades/Grade'

jest.mock('../../../configs/clientConfig', () => ({
  CLIENT_CONFIG: {
    CDN_BASE_URL: 'https://cdn.example.com'
  }
}))

const ydsScale = gradeContextToGradeScales[GradeContexts.US]?.sport as string

function media (id: string): MediaWithTags {
  return { id, mediaUrl: `/media/${id}.jpg` } as unknown as MediaWithTags
}

function area (overrides: Record<string, unknown> = {}): AreaType {
  return {
    areaName: '(1) Yosemite Valley',
    pathTokens: ['USA', 'California', 'Yosemite Valley'],
    aggregate: {
      byDiscipline: {
        sport: { total: 2 },
        trad: { total: 3 },
        boulder: { total: 0 },
        aid: { total: 0 }
      }
    },
    media: [],
    ...overrides
  } as unknown as AreaType
}

function climb (overrides: Record<string, unknown> = {}): Climb {
  return {
    name: 'Classic Route',
    type: { sport: true },
    grades: { [ydsScale]: '5.10a' },
    parent: {
      gradeContext: GradeContexts.US,
      metadata: { isBoulder: false }
    },
    safety: SafetyType.PG,
    fa: 'First Ascent',
    pathTokens: ['USA', 'California', 'Yosemite', 'Valley'],
    media: [],
    ...overrides
  } as unknown as Climb
}

describe('SEO hooks', () => {
  describe('useAreaSeo', () => {
    it('builds area title, description and preview images', () => {
      const result = useAreaSeo({ area: area({ media: [media('area-photo')] }) })

      expect(result.pageTitle).toBe('California • Yosemite Valley Area • 5 climbs')
      expect(result.pageDescription).toBe('Sport 2 · Trad 3')
      expect(result.pageImages).toEqual([
        'https://cdn.example.com//media/area-photo.jpg?w=1200&ch=630&cy=center&format=jpg&q=85'
      ])
    })

    it('handles single-climb areas without wall prefix and empty disciplines', () => {
      const result = useAreaSeo({
        area: area({
          areaName: 'Alabama',
          pathTokens: ['USA'],
          aggregate: { byDiscipline: { sport: { total: 1 } } },
          media: []
        })
      })

      expect(result.pageTitle).toBe('Alabama Area')
      expect(result.pageDescription).toBe('Sport 1')
      expect(result.pageImages).toEqual([])

      const empty = useAreaSeo({
        area: area({
          areaName: 'Empty',
          pathTokens: ['USA'],
          aggregate: { byDiscipline: {} },
          media: []
        })
      })
      expect(empty.pageTitle).toBe('Empty Area')
      expect(empty.pageDescription).toBe('')
    })
  })

  describe('useClimbSeo', () => {
    it('builds climb title, location description and images', () => {
      const result = useClimbSeo({ climb: climb({ media: [media('climb-photo')] }) })

      expect(result.pageTitle).toBe('Classic Route · 5.10a PG · Sport')
      expect(result.pageDescription).toBe('FA: First Ascent · Located in Yosemite · California')
      expect(result.pageImages).toEqual([
        'https://cdn.example.com/media/climb-photo.jpg?w=1200&ch=630&cy=center&format=jpg&q=85'
      ])
    })

    it('omits safety, fc/fa and wall text when unavailable', () => {
      const result = useClimbSeo({
        climb: climb({
          fa: null,
          safety: SafetyType.UNSPECIFIED,
          pathTokens: ['USA', 'California'],
          media: []
        })
      })

      expect(result.pageTitle).toBe('Classic Route · 5.10a · Sport')
      expect(result.pageDescription).toBe(' · Located in ')
      expect(result.pageImages).toEqual([])

      const ungraded = useClimbSeo({
        climb: climb({
          grades: {},
          type: {},
          fa: null,
          safety: undefined,
          media: []
        })
      })
      expect(ungraded.pageTitle).toBe('Classic Route')
    })
  })

  describe('useUserProfileSeo', () => {
    it('builds profile title and images', () => {
      const result = useUserProfileSeo({
        username: 'climber_1',
        fullName: 'Climber One',
        imageList: [media('profile-photo')]
      })

      expect(result.author).toBe('/u/climber_1')
      expect(result.pageTitle).toBe('Climber One (/u/climber_1) •  1 Photo on OpenBeta')
      expect(result.pageImages).toEqual([
        'https://cdn.example.com//media/profile-photo.jpg?w=1200&ch=630&cy=center&format=jpg&q=90'
      ])
    })

    it('uses defaults and pluralizes photo count', () => {
      const result = useUserProfileSeo({})

      expect(result.author).toBe('/u/')
      expect(result.pageTitle).toBe(' (/u/) •  0 Photos on OpenBeta')
      expect(result.pageImages).toEqual([])
    })
  })
})
