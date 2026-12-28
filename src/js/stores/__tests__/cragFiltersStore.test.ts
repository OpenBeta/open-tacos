/**
 * @jest-environment node
 */
import { getAreaByUUID, getCragDetailsNear } from '../../graphql/api'
import { AreaType } from '../../types'
import { BAND_BY_INDEX, freeScoreToBandIndex, vScoreToBandIndex } from '../../grades/bandUtil'
import { BOULDER_DEFS, YDS_DEFS } from '../../grades/rangeDefs'
import { actions, cragFiltersStore, rootStore, store, useStore } from '../index'

jest.mock('../media', () => ({
  userMediaStore: {
    get: jest.fn(),
    set: jest.fn(),
    use: jest.fn()
  }
}))

jest.mock('../../graphql/api', () => ({
  getCragDetailsNear: jest.fn(),
  getAreaByUUID: jest.fn()
}))

const mockedGetCragDetailsNear = getCragDetailsNear as jest.Mock
const mockedGetAreaByUUID = getAreaByUUID as jest.Mock

const RESET_STATE = {
  placeId: '',
  searchText: '',
  crags: [],
  allGeoJson: undefined,
  total: 0,
  lnglat: [0, 0],
  isLoading: false,
  trad: true,
  sport: true,
  boulder: true,
  tr: true,
  freeRange: [4, 8],
  boulderRange: [0, 4],
  boulderingRange: {
    scores: [0, 0],
    labels: ['V-easy', 'V3']
  },
  radius: {
    rangeMeters: [0, 48000],
    rangeIndices: [0, 1]
  },
  pagination: {
    currentItems: [],
    pageCount: 0,
    itemOffset: 0,
    currentPage: 0
  },
  map: {
    hover: {
      areaId: null,
      lnglat: [0, 0]
    },
    active: {
      areaId: null,
      lnglat: [0, 0]
    }
  }
}

const emptyBands = { beginner: 0, intermediate: 0, advanced: 0, expert: 0 }
const beginnerBands = { beginner: 2, intermediate: 0, advanced: 0, expert: 0 }
const beginnerOnlyBands = { beginner: 1, intermediate: 0, advanced: 0, expert: 0 }

function makeCrag (discipline: string, bands: typeof emptyBands, id = 'area-1'): AreaType {
  return {
    areaName: '(1) Test Crag',
    totalClimbs: 1,
    density: 1,
    metadata: {
      areaId: id,
      lng: -122.1,
      lat: 45.2,
      leaf: true
    },
    aggregate: {
      byDiscipline: {
        [discipline]: { total: 1, bands }
      }
    }
  } as unknown as AreaType
}

describe('cragFiltersStore', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    cragFiltersStore.set.mergeState(RESET_STATE as any)
    mockedGetCragDetailsNear.mockResolvedValue({ data: [] })
    mockedGetAreaByUUID.mockReturnValue(null)
  })

  describe('range selectors', () => {
    it('returns default display and score ranges', () => {
      expect(cragFiltersStore.get.displayFreeRange()).toEqual([
        YDS_DEFS[4].label,
        YDS_DEFS[8].label
      ])
      expect(cragFiltersStore.get.displayBoulderRange()).toEqual([
        BOULDER_DEFS[0].label,
        BOULDER_DEFS[4].label
      ])
      expect(cragFiltersStore.get.scoreFreeRange()).toEqual([
        YDS_DEFS[4].score,
        YDS_DEFS[8].score
      ])
      expect(cragFiltersStore.get.scoreBoulderRange()).toEqual([
        BOULDER_DEFS[0].score,
        BOULDER_DEFS[4].score
      ])
    })

    it('maps score ranges to grade band ranges', () => {
      expect(cragFiltersStore.get.freeBandRange()).toEqual([
        freeScoreToBandIndex(YDS_DEFS[4].score),
        freeScoreToBandIndex(YDS_DEFS[8].score)
      ])
      expect(cragFiltersStore.get.boulderBandRange()).toEqual([
        vScoreToBandIndex(BOULDER_DEFS[0].score),
        vScoreToBandIndex(BOULDER_DEFS[4].score)
      ])
    })
  })

  describe('grade band range selectors', () => {
    beforeEach(() => {
      cragFiltersStore.set.freeRange([0, 0])
      cragFiltersStore.set.boulderRange([0, 0])
    })

    it('counts climbs within the free/boulder band ranges and ignores missing bands', () => {
      const bands = { beginner: 2, intermediate: 3, advanced: 4, expert: 5 }
      const outOfRangeBands = { beginner: 0, intermediate: 3, advanced: 0, expert: 0 }
      const bandKey = BAND_BY_INDEX[0]

      expect(bandKey).toBe('beginner')
      expect(cragFiltersStore.get.withinSportRangeCount(bands)).toBe(2)
      expect(cragFiltersStore.get.withinTradRangeCount(bands)).toBe(2)
      expect(cragFiltersStore.get.withinTrRangeCount(bands)).toBe(2)
      expect(cragFiltersStore.get.withinBoulderRangeCount(bands)).toBe(2)

      expect(cragFiltersStore.get.withinSportRangeCount(outOfRangeBands)).toBe(0)
      expect(cragFiltersStore.get.withinTradRangeCount(outOfRangeBands)).toBe(0)
      expect(cragFiltersStore.get.withinTrRangeCount(outOfRangeBands)).toBe(0)
      expect(cragFiltersStore.get.withinBoulderRangeCount(outOfRangeBands)).toBe(0)

      expect(cragFiltersStore.get.withinSportRangeCount(undefined)).toBe(0)
      expect(cragFiltersStore.get.withinTradRangeCount(undefined)).toBe(0)
      expect(cragFiltersStore.get.withinTrRangeCount(undefined)).toBe(0)
      expect(cragFiltersStore.get.withinBoulderRangeCount(undefined)).toBe(0)
    })

    it('checks whether a band range overlaps the selected range', () => {
      expect(cragFiltersStore.get.withinFreeRange({ beginner: 2, intermediate: 0, advanced: 0, expert: 0 })).toBe(true)
      expect(cragFiltersStore.get.withinFreeRange({ beginner: 0, intermediate: 2, advanced: 0, expert: 0 })).toBe(false)
      expect(cragFiltersStore.get.withinBoulderRange({ beginner: 2, intermediate: 0, advanced: 0, expert: 0 })).toBe(true)
      expect(cragFiltersStore.get.withinBoulderRange({ beginner: 0, intermediate: 2, advanced: 0, expert: 0 })).toBe(false)
      expect(cragFiltersStore.get.withinFreeRange(undefined)).toBe(false)
      expect(cragFiltersStore.get.withinBoulderRange(undefined)).toBe(false)
    })
  })

  describe('inMyRange selectors', () => {
    beforeEach(() => {
      cragFiltersStore.set.freeRange([0, 0])
      cragFiltersStore.set.boulderRange([0, 0])
    })

    it('matches a crag when any enabled discipline overlaps the selected range', () => {
      expect(cragFiltersStore.get.inMyRange(makeCrag('trad', beginnerBands))).toBe(true)
      expect(cragFiltersStore.get.inMyRange(makeCrag('sport', beginnerBands))).toBe(true)
      expect(cragFiltersStore.get.inMyRange(makeCrag('boulder', beginnerBands))).toBe(true)
      expect(cragFiltersStore.get.inMyRange(makeCrag('tr', beginnerBands))).toBe(true)
      expect(cragFiltersStore.get.inMyRange(makeCrag('sport', emptyBands))).toBe(false)
      expect(cragFiltersStore.get.inMyRange({ aggregate: { byDiscipline: {} } } as unknown as AreaType)).toBe(false)
    })

    it('respects discipline toggles', () => {
      cragFiltersStore.set.sport(false)
      expect(cragFiltersStore.get.inMyRange(makeCrag('sport', beginnerBands))).toBe(false)

      cragFiltersStore.set.trad(false)
      cragFiltersStore.set.boulder(false)
      cragFiltersStore.set.tr(false)
      expect(cragFiltersStore.get.inMyRange(makeCrag('trad', beginnerBands))).toBe(false)
    })

    it('sums matching climbs across all enabled disciplines', () => {
      const aggregate = {
        byDiscipline: {
          trad: { total: 2, bands: { ...emptyBands, beginner: 2 } },
          sport: { total: 3, bands: { ...emptyBands, beginner: 3 } },
          boulder: { total: 4, bands: { ...emptyBands, beginner: 4 } },
          tr: { total: 5, bands: { ...emptyBands, beginner: 5 } }
        }
      } as any

      expect(cragFiltersStore.get.inMyRangeCount(aggregate)).toBe(14)

      cragFiltersStore.set.sport(false)
      expect(cragFiltersStore.get.inMyRangeCount(aggregate)).toBe(11)
      expect(cragFiltersStore.get.inMyRangeCount({ byDiscipline: {} } as any)).toBe(0)
    })
  })

  it('resolves cached areas by id', () => {
    const area = { uuid: 'area-1', areaName: 'Cached Area' }
    mockedGetAreaByUUID.mockReturnValue(area)

    expect(cragFiltersStore.get.areaById('area-1')).toBe(area)
    expect(mockedGetAreaByUUID).toHaveBeenCalledWith('area-1')
  })

  describe('pagination and map actions', () => {
    it('updates pagination for the first page and subsequent offsets', () => {
      const crags = Array.from({ length: 45 }, (_, index) => ({ areaName: `Area ${index}` })) as unknown as AreaType[]
      cragFiltersStore.set.crags(crags)

      cragFiltersStore.set.updatePagination(true)
      expect(cragFiltersStore.get.pagination()).toEqual({
        currentItems: crags.slice(0, 20),
        pageCount: 3,
        itemOffset: 0,
        currentPage: 0
      })

      cragFiltersStore.set.pagination({
        ...cragFiltersStore.get.pagination(),
        itemOffset: 20
      })
      cragFiltersStore.set.updatePagination(false)
      expect(cragFiltersStore.get.pagination()).toEqual({
        currentItems: crags.slice(20, 40),
        pageCount: 3,
        itemOffset: 20,
        currentPage: 1
      })
    })

    it('jumps to a page and recomputes pagination without mutating crags', () => {
      const crags = Array.from({ length: 45 }, (_, index) => ({ areaName: `Area ${index}` })) as unknown as AreaType[]
      cragFiltersStore.set.crags(crags)
      cragFiltersStore.set.pagination({
        currentItems: [],
        pageCount: 3,
        itemOffset: 0,
        currentPage: 0
      })

      cragFiltersStore.set.toPage(1)

      expect(cragFiltersStore.get.pagination().itemOffset).toBe(20)
      expect(cragFiltersStore.get.pagination().currentPage).toBe(1)
      expect(cragFiltersStore.get.pagination().currentItems).toEqual(crags.slice(20, 40))
    })

    it('sets and clears the active map marker', () => {
      cragFiltersStore.set.setActiveMarker('area-1', [10, 20])
      expect(cragFiltersStore.get.map().active).toEqual({
        areaId: 'area-1',
        lnglat: [10, 20]
      })

      cragFiltersStore.set.deactivateActiveMarker()
      expect(cragFiltersStore.get.map().active).toEqual({
        areaId: null,
        lnglat: null
      })
    })
  })

  describe('data fetching actions', () => {
    it('fetches crags, filters by range, stores geojson and updates pagination', async () => {
      cragFiltersStore.set.freeRange([0, 0])
      cragFiltersStore.set.boulderRange([0, 0])
      cragFiltersStore.set.placeId('place-1')
      cragFiltersStore.set.lnglat([10, 20])
      cragFiltersStore.set.radius({ rangeMeters: [0, 500], rangeIndices: [0, 1] })
      cragFiltersStore.set.setActiveMarker('old-area', [1, 1])
      const inRange = makeCrag('sport', beginnerOnlyBands, 'in-range')
      const outOfRange = makeCrag('sport', { ...emptyBands, intermediate: 1 }, 'out-range')
      mockedGetCragDetailsNear.mockResolvedValue({ data: [inRange, outOfRange] })

      await cragFiltersStore.set.fetchData()

      expect(mockedGetCragDetailsNear).toHaveBeenCalledWith(
        'place-1',
        [10, 20],
        [0, 500],
        true
      )
      expect(cragFiltersStore.get.crags()).toEqual([inRange])
      expect(cragFiltersStore.get.total()).toBe(1)
      expect(cragFiltersStore.get.isLoading()).toBe(false)
      expect(cragFiltersStore.get.allGeoJson().features).toHaveLength(2)
      expect(cragFiltersStore.get.pagination().currentItems).toEqual([inRange])
      expect(cragFiltersStore.get.map().active).toEqual({ areaId: null, lnglat: null })
    })

    it('updates radius, search location, ranges and climb types through fetchData', async () => {
      await cragFiltersStore.set.updateRadius({ rangeMeters: [0, 100], rangeIndices: [0, 1] })
      expect(cragFiltersStore.get.radius()).toEqual({
        rangeMeters: [0, 100],
        rangeIndices: [0, 1]
      })
      expect(mockedGetCragDetailsNear).toHaveBeenCalledWith('', [0, 0], [0, 100], true)

      await cragFiltersStore.set.validLnglat('Yosemite', 'place-2', [3, 4])
      expect(cragFiltersStore.get.searchText()).toBe('Yosemite')
      expect(cragFiltersStore.get.placeId()).toBe('place-2')
      expect(cragFiltersStore.get.lnglat()).toEqual([3, 4])
      expect(mockedGetCragDetailsNear).toHaveBeenLastCalledWith('place-2', [3, 4], [0, 100], true)

      await cragFiltersStore.set.updateFreeRange([0, 2])
      expect(cragFiltersStore.get.freeRange()).toEqual([0, 2])
      await cragFiltersStore.set.updateBoulderRange([1, 3])
      expect(cragFiltersStore.get.boulderRange()).toEqual([1, 3])
      await cragFiltersStore.set.updateClimbTypes({
        sport: true,
        tr: true,
        bouldering: true
      })
      expect(cragFiltersStore.get.sport()).toBe(true)
      expect(cragFiltersStore.get.trad()).toBe(false)
      expect(cragFiltersStore.get.tr()).toBe(true)
      expect(cragFiltersStore.get.boulder()).toBe(true)
      expect(mockedGetCragDetailsNear).toHaveBeenCalledTimes(5)
    })
  })

  it('exposes root store aliases', () => {
    expect(rootStore.filters).toBe(cragFiltersStore)
    expect(store.filters.displayFreeRange()).toEqual(cragFiltersStore.get.displayFreeRange())
    expect(typeof actions.filters.updatePagination).toBe('function')
    expect(useStore()).toBeDefined()
  })
})
