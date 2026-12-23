import { AreaType } from '../../types'
import { calculatePagination, geojsonifyCrag } from '../util'

describe('store utilities', () => {
  it('calculates pagination slices and page metadata', () => {
    const whole = [1, 2, 3, 4, 5].map(id => ({ areaName: `Area ${id}` })) as unknown as AreaType[]

    expect(calculatePagination({ itemOffset: 0, itemsPerPage: 2, whole })).toEqual({
      currentItems: whole.slice(0, 2),
      pageCount: 3,
      itemOffset: 0,
      currentPage: 0
    })

    expect(calculatePagination({ itemOffset: 4, itemsPerPage: 2, whole })).toEqual({
      currentItems: whole.slice(4, 6),
      pageCount: 3,
      itemOffset: 4,
      currentPage: 2
    })

    expect(calculatePagination({ itemOffset: 0, itemsPerPage: 2, whole: [] })).toEqual({
      currentItems: [],
      pageCount: 0,
      itemOffset: 0,
      currentPage: 0
    })
  })

  it('converts a crag into a geojson point feature', () => {
    const crag = {
      areaName: '(1) Test Crag',
      metadata: {
        areaId: 'area-id',
        lng: -122.1,
        lat: 45.2,
        leaf: true
      },
      totalClimbs: 12,
      density: 3.5
    } as unknown as AreaType

    const feature = geojsonifyCrag(crag, true)

    expect(feature.type).toBe('Feature')
    expect(feature.geometry).toEqual({ type: 'Point', coordinates: [-122.1, 45.2] })
    expect(feature.properties).toEqual({
      id: 'area-id',
      name: 'Test Crag',
      lng: -122.1,
      lat: 45.2,
      totalClimbs: 12,
      density: 3.5,
      isInMyRange: true,
      leaf: true
    })
  })
})
