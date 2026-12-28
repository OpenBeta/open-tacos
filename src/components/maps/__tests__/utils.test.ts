import { tileToFeature } from '../utils'
import { CragGroupTileProps, CragTileProps } from '../TileTypes'
import { Point, Polygon } from '@turf/helpers'

describe('maps/utils tileToFeature', () => {
  const mapInstance = { project: jest.fn() } as any
  const pointGeometry: Point = { type: 'Point', coordinates: [-119.5, 37.8] }
  const polygonGeometry: Polygon = {
    type: 'Polygon',
    coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]]
  }

  const cragProps: CragTileProps = {
    id: 'crag-1',
    name: 'Half Dome',
    ancestors: JSON.stringify(['USA', 'California']),
    pathTokens: JSON.stringify(['USA', 'California', 'Yosemite']),
    content: JSON.stringify({ description: 'Big wall' }),
    climbs: JSON.stringify([{ id: 'climb-1', name: 'Regular Northwest Face', type: { trad: true } }]),
    media: JSON.stringify([{ mediaId: 'media-1', mediaUrl: '/img.jpg' }]),
    totalClimbs: 12
  }

  const areaProps: CragGroupTileProps = {
    id: 'area-1',
    areaName: 'Yosemite',
    pathTokens: JSON.stringify(['USA', 'California']),
    ancestors: JSON.stringify(['USA']),
    media: JSON.stringify([{ mediaId: 'media-2', mediaUrl: '/img2.jpg' }]),
    children: JSON.stringify([{ id: 'child-1', areaName: 'Valley', totalClimbs: 10, aggregate: {} }]),
    content: JSON.stringify({ description: 'National park' }),
    totalClimbs: 20,
    aggregate: JSON.stringify({ byGradeBand: { beginner: 1, intermediate: 2, advanced: 3, expert: 4 } })
  }

  it('transforms crag marker and label features', () => {
    for (const layerType of ['crag-markers', 'crag-name-labels']) {
      const result = tileToFeature(layerType, { x: 1, y: 2 }, pointGeometry, cragProps, mapInstance)
      expect(result?.type).toBe(layerType)
      expect(result?.point).toEqual({ x: 1, y: 2 })
      expect(result?.geometry).toEqual(pointGeometry)
      expect(result?.mapInstance).toBe(mapInstance)
      expect(result?.data).toMatchObject({
        id: 'crag-1',
        name: 'Half Dome',
        areaName: 'Half Dome',
        totalClimbs: 12
      })
      expect((result?.data as any).ancestors).toEqual(['USA', 'California'])
      expect((result?.data as any).pathTokens).toEqual(['USA', 'California', 'Yosemite'])
      expect((result?.data as any).climbs).toEqual([{ id: 'climb-1', name: 'Regular Northwest Face', type: { trad: true } }])
      expect((result?.data as any).media).toEqual([{ mediaId: 'media-1', mediaUrl: '/img.jpg' }])
      expect((result?.data as any).content).toEqual({ description: 'Big wall' })
    }
  })

  it('transforms area boundary features', () => {
    const result = tileToFeature('area-boundaries', { x: 3, y: 4 }, polygonGeometry, areaProps, mapInstance)
    expect(result?.type).toBe('area-boundaries')
    expect(result?.point).toEqual({ x: 3, y: 4 })
    expect(result?.geometry).toEqual(polygonGeometry)
    expect(result?.data).toMatchObject({ id: 'area-1', areaName: 'Yosemite', totalClimbs: 20 })
    expect((result?.data as any).ancestors).toEqual(['USA'])
    expect((result?.data as any).pathTokens).toEqual(['USA', 'California'])
    expect((result?.data as any).subareas).toHaveLength(1)
    expect((result?.data as any).subareas[0].areaName).toBe('Valley')
    expect((result?.data as any).media).toEqual([{ mediaId: 'media-2', mediaUrl: '/img2.jpg' }])
    expect((result?.data as any).content).toEqual({ description: 'National park' })
    expect((result?.data as any).aggregate).toEqual({ byGradeBand: { beginner: 1, intermediate: 2, advanced: 3, expert: 4 } })
  })

  it('returns null for unsupported layers', () => {
    expect(tileToFeature('other-layer', { x: 0, y: 0 }, pointGeometry, cragProps, mapInstance)).toBeNull()
  })
})
