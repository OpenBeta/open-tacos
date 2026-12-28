/**
 * @jest-environment node
 */
import { notFound } from 'next/navigation'
import { ClimbTypeToColor } from '../constants'
import {
  AreaType,
  ClimbDisciplineRecord,
  ClimbType,
  MediaConnection,
  MediaWithTags
} from '../types'
import {
  areaLeftRightIndexComparator,
  checkUsername,
  climbLeftRightIndexComparator,
  computeClimbingPercentsAndColors,
  debounced,
  decodeHtmlEntities,
  getAreaPageFriendlyUrl,
  getClimbPageFriendlyUrl,
  getDisciplineList,
  getFriendlySlug,
  getMapHref,
  getSlug,
  getUploadDateSummary,
  invalidateAreaPageCache,
  invalidateClimbPageCache,
  invalidateHomePageCache,
  parseUuidAsFirstParam,
  pathOrParentIdToGitHubLink,
  relayMediaConnectionToMediaArray,
  sanitizeName,
  sortByLeftRightIndex,
  urlResolver
} from '../utils'

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  })
}))

const mockedNotFound = notFound as jest.Mock
const VALID_UUID = '9e2f1c84-4c55-4f0c-a2b4-0e961b9d6f3a'

describe('utils extended coverage', () => {
  describe('path and name helpers', () => {
    it('builds a GitHub content link', () => {
      expect(pathOrParentIdToGitHubLink('areas/foo', 'bar'))
        .toBe('https://github.com/OpenBeta/opentacos-content/blob/develop/content/areas/foo/bar.md')
    })

    it('decodes common HTML entities in names', () => {
      expect(decodeHtmlEntities('Climb &amp; Route')).toBe('Climb & Route')
      expect(decodeHtmlEntities('&lt;b&gt; &quot;Quoted&quot; &apos;name&apos;')).toBe('<b> "Quoted" \'name\'')
      expect(decodeHtmlEntities('5.10a &#x27;test&#x27; &#38; more')).toBe("5.10a 'test' & more")
      expect(decodeHtmlEntities('A &amp;lt; B')).toBe('A &lt; B')
      expect(decodeHtmlEntities('A &unknown; B')).toBe('A &unknown; B')
      expect(decodeHtmlEntities('&#xD800;')).toBe('&#xD800;')
      expect(decodeHtmlEntities(null)).toBe('')
    })

    it('sanitizes leading area/climb numbering prefixes', () => {
      expect(sanitizeName('(1) First Route')).toBe('First Route')
      expect(sanitizeName('(aa) Second Route')).toBe('Second Route')
      expect(sanitizeName('12:Arete')).toBe('Arete')
      expect(sanitizeName('A.Route')).toBe('Route')
      expect(sanitizeName('Route With No Prefix')).toBe('Route With No Prefix')
      expect(sanitizeName('(1) Route &amp; More')).toBe('Route & More')
    })

    it('validates username length boundaries', () => {
      expect(checkUsername('a'.repeat(30))).toBe(true)
      expect(checkUsername('a'.repeat(31))).toBe(false)
      expect(checkUsername('')).toBe(false)
    })

    it('produces crag/areas slugs from area flags', () => {
      expect(getSlug('area-1', true)).toBe('/crag/area-1')
      expect(getSlug('area-1', false, 0)).toBe('/crag/area-1')
      expect(getSlug('area-1', false, 2)).toBe('/areas/area-1')
      expect(getSlug('area-1', false)).toBe('/areas/area-1')
    })

    it('slugifies names and truncates long friendly slugs to 50 characters', () => {
      expect(getFriendlySlug('My Route  Name!')).toBe('my-route-name')
      expect(getFriendlySlug('Climb &amp; Route')).toBe('climb-and-route')
      expect(getFriendlySlug('A'.repeat(60))).toHaveLength(50)
    })

    it('builds friendly area and climb page urls', () => {
      expect(getAreaPageFriendlyUrl('area-id', 'Some Area')).toBe('/area/area-id/some-area')
      expect(getClimbPageFriendlyUrl('climb-id', 'Some Route')).toBe('/climb/climb-id/some-route')
    })

    it('resolves destination urls by type', () => {
      expect(urlResolver(0, 'climb-id', 'Some Route')).toBe('/climb/climb-id')
      expect(urlResolver(1, 'area-id', 'Some Area')).toBe('/area/area-id/some-area')
      expect(urlResolver(3, 'user-id', 'User')).toBe('/u/user-id')
      expect(urlResolver(99, 'dest', 'Name')).toBeNull()
      expect(urlResolver(0, null, 'Name')).toBeNull()
    })

    it('builds a Google Maps link', () => {
      expect(getMapHref({ lat: 45.1, lng: -122.2 }))
        .toBe('https://www.google.com/maps/place/45.1,-122.2')
    })
  })

  describe('climb and media transformations', () => {
    it('computes climbing percents and colors from disciplines', () => {
      const climbs = [
        { type: { sport: true, trad: false } },
        { type: { sport: true, trad: true } }
      ] as unknown as ClimbType[]

      const result = computeClimbingPercentsAndColors(climbs)

      expect(result.percents[0]).toBeCloseTo(66.666, 2)
      expect(result.percents[1]).toBeCloseTo(33.333, 2)
      expect(result.colors).toEqual([ClimbTypeToColor.sport, ClimbTypeToColor.trad])
    })

    it('returns empty percents/colors for no climbs', () => {
      expect(computeClimbingPercentsAndColors([])).toEqual({ percents: [], colors: [] })
    })

    it('returns only enabled disciplines', () => {
      const disciplines: Partial<ClimbDisciplineRecord> = {
        sport: true,
        trad: false,
        bouldering: true
      }

      expect(getDisciplineList(disciplines)).toEqual(['sport', 'bouldering'])
    })

    it('converts relay media edges into a media array', () => {
      const media = [{ id: 'm1' }, { id: 'm2' }] as unknown as MediaWithTags[]
      const connection = {
        edges: media.map(node => ({ node, cursor: 'c' }))
      } as unknown as MediaConnection

      expect(relayMediaConnectionToMediaArray(connection)).toEqual(media)
      expect(relayMediaConnectionToMediaArray(null as unknown as MediaConnection)).toEqual([])
    })

    it('sorts by leftRightIndex without mutating the input', () => {
      const a = { name: 'a', metadata: { leftRightIndex: 3 } } as unknown as ClimbType
      const b = { name: 'b', metadata: { leftRightIndex: 1 } } as unknown as ClimbType
      const list = [a, b]

      const sorted = sortByLeftRightIndex(list)

      expect(sorted).toEqual([b, a])
      expect(list).toEqual([a, b])
    })

    it('compares climb and area leftRightIndex including missing indexes', () => {
      const climb1 = { metadata: { leftRightIndex: 1 } } as unknown as ClimbType
      const climb2 = { metadata: { leftRightIndex: 2 } } as unknown as ClimbType
      const climbMissing = { metadata: {} } as unknown as ClimbType

      expect(climbLeftRightIndexComparator(climb1, climb2)).toBe(-1)
      expect(climbLeftRightIndexComparator(climb2, climb1)).toBe(1)
      expect(climbLeftRightIndexComparator(climb1, climb1)).toBe(0)
      expect(climbLeftRightIndexComparator(climbMissing, climb1)).toBe(-1)

      const area1 = { metadata: { leftRightIndex: 1 } } as unknown as AreaType
      const area2 = { metadata: { leftRightIndex: 2 } } as unknown as AreaType
      const areaMissing = { metadata: {} } as unknown as AreaType

      expect(areaLeftRightIndexComparator(area1, area2)).toBe(-1)
      expect(areaLeftRightIndexComparator(area2, area1)).toBe(1)
      expect(areaLeftRightIndexComparator(area1, area1)).toBe(0)
      expect(areaLeftRightIndexComparator(areaMissing, area1)).toBe(-1)
    })
  })

  describe('dates, debounce and cache invalidation', () => {
    it('formats dates older than a year as month/year and recent dates relatively', () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-15T12:00:00Z'))

      try {
        expect(getUploadDateSummary(new Date('2024-05-01T12:00:00Z'))).toBe('May 2024')
        expect(getUploadDateSummary(new Date('2026-12-14T12:00:00Z'))).toBe('1 day ago')
      } finally {
        jest.useRealTimers()
      }
    })

    it('debounces rapid calls and resolves the latest call', async () => {
      jest.useFakeTimers()
      try {
        const first = debounced([{ id: 1 }])
        const second = debounced([{ id: 2 }])
        expect(first).toBeInstanceOf(Promise)
        await jest.advanceTimersByTimeAsync(300)
        await expect(second).resolves.toEqual([{ id: 2 }])
      } finally {
        jest.useRealTimers()
      }
    })

    it('calls cache invalidation endpoints', async () => {
      const fetchMock = jest.fn().mockResolvedValue({ ok: true })
      global.fetch = fetchMock as unknown as typeof fetch

      await invalidateAreaPageCache('area-1')
      await invalidateClimbPageCache('climb-1')
      await invalidateHomePageCache()

      expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/invalidateAreaPageCache?uuid=area-1', { cache: 'no-store' })
      expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/invalidateClimbPageCache?uuid=climb-1', { cache: 'no-store' })
      expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/invalidateHomePageCache', { cache: 'no-store' })
    })

    it('swallows cache invalidation fetch errors', async () => {
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
      global.fetch = jest.fn().mockRejectedValue(new Error('network down')) as unknown as typeof fetch

      await expect(invalidateAreaPageCache('area-1')).resolves.toBeUndefined()
      await expect(invalidateClimbPageCache('climb-1')).resolves.toBeUndefined()
      await expect(invalidateHomePageCache()).resolves.toBeUndefined()
      expect(consoleLogSpy).toHaveBeenCalledTimes(3)
      consoleLogSpy.mockRestore()
    })
  })

  describe('parseUuidAsFirstParam', () => {
    let consoleErrorSpy: jest.SpyInstance

    beforeEach(() => {
      mockedNotFound.mockClear()
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
      consoleErrorSpy.mockRestore()
    })

    it('returns a valid uuid from the first catch-all segment', () => {
      const result = parseUuidAsFirstParam({ params: { slug: [VALID_UUID, 'name'] } } as any)

      expect(result).toBe(VALID_UUID)
      expect(mockedNotFound).not.toHaveBeenCalled()
    })

    it('calls notFound for missing slug arrays', () => {
      expect(() => parseUuidAsFirstParam({ params: {} } as any)).toThrow('NEXT_NOT_FOUND')
      expect(() => parseUuidAsFirstParam({ params: { slug: [] } } as any)).toThrow('NEXT_NOT_FOUND')
      expect(mockedNotFound).toHaveBeenCalledTimes(2)
    })

    it('logs and calls notFound for an invalid uuid', () => {
      expect(() => parseUuidAsFirstParam({ params: { slug: ['not-a-uuid'] } } as any))
        .toThrow('NEXT_NOT_FOUND')
      expect(consoleErrorSpy).toHaveBeenCalledWith('Invalid uuid', 'not-a-uuid')
      expect(mockedNotFound).toHaveBeenCalled()
    })
  })
})
