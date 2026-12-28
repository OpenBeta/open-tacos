import axios from 'axios'
import { Storage } from '@google-cloud/storage'
import Typesense from 'typesense'
import { bboxFromGeoJson, bbox2Viewport } from '../GeoHelpers'
import { uploadPhoto, deleteMediaFromStorage } from '../userApi/media'
import { getSignedUrlForUpload, deleteMediaFromBucket } from '../media/storageClient'
import {
  typesenseSearch,
  climbSearchByName,
  areaSearchByName,
  multiSearch
} from '../typesense/TypesenseClient'
import { getMediaForFeedSC } from '../graphql/gql/serverApi'
import { getClient } from '../graphql/ServerClient'

jest.mock('axios', () => {
  const client = {
    get: jest.fn(),
    put: jest.fn(),
    post: jest.fn()
  }
  return {
    __esModule: true,
    default: { create: jest.fn(() => client) },
    create: jest.fn(() => client),
    __client: client
  }
})
jest.mock('@google-cloud/storage', () => {
  const getSignedUrl = jest.fn()
  const fileDelete = jest.fn()
  const file = jest.fn(() => ({ getSignedUrl, delete: fileDelete }))
  const bucket = jest.fn(() => ({ file }))
  const Storage = jest.fn(() => ({ bucket }))
  return { Storage }
})
jest.mock('typesense', () => {
  const search = jest.fn()
  const documents = jest.fn(() => ({ search }))
  const collections = jest.fn(() => ({ documents }))
  const perform = jest.fn()
  const multiSearch = { perform }
  const Client = jest.fn(() => ({ collections, multiSearch }))
  return { __esModule: true, default: { Client }, Client }
})
jest.mock('../graphql/ServerClient', () => ({
  getClient: jest.fn()
}))

const axiosClient = (axios.create as jest.Mock)() as {
  get: jest.Mock
  put: jest.Mock
  post: jest.Mock
}
const storageInstance = (Storage as unknown as jest.Mock).mock.results[0].value
const storageBucket = storageInstance.bucket('') as { file: jest.Mock }
const storageFile = storageBucket.file('x') as { getSignedUrl: jest.Mock, delete: jest.Mock }
const typesenseInstance = ((Typesense as any).Client as jest.Mock).mock.results[0].value
const searchMock = typesenseInstance.collections().documents().search as jest.Mock
const multiSearchPerform = typesenseInstance.multiSearch.perform as jest.Mock
const mockedGetClient = getClient as jest.Mock

describe('miscellaneous clients and helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('calculates bounding boxes and viewport for points and polygons', () => {
    const pointFeature: any = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [10, 20] },
      properties: {}
    }
    expect(bboxFromGeoJson(pointFeature)).toEqual([9.995, 19.995, 10.005, 20.005])

    const polygonFeature: any = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[[0, 0], [2, 0], [2, 3], [0, 3], [0, 0]]]
      },
      properties: {}
    }
    expect(bboxFromGeoJson(polygonFeature)).toEqual([0, 0, 2, 3])
    const viewport = bbox2Viewport([0, 0, 2, 3], 800, 600)
    expect(viewport).toBeDefined()
    expect(viewport.longitude).toBeCloseTo(1)
    expect(viewport.latitude).toBeCloseTo(1.5)
  })

  it('uploads photos and deletes media through axios endpoints', async () => {
    axiosClient.get.mockResolvedValueOnce({
      data: { url: 'https://upload.test/signed', fullFilename: 'https://cdn.test/full.jpg' }
    })
    axiosClient.put.mockResolvedValueOnce({ status: 200 })
    await expect(uploadPhoto('my photo.jpg', new ArrayBuffer(4))).resolves.toBe('https://cdn.test/full.jpg')
    expect(axiosClient.get).toHaveBeenCalledWith('/api/user/get-signed-url?filename=my%20photo.jpg')
    expect(axiosClient.put).toHaveBeenCalledWith(
      'https://upload.test/signed',
      expect.any(ArrayBuffer),
      { headers: { 'Content-Type': 'image/jpeg' } }
    )

    axiosClient.get.mockResolvedValueOnce({
      data: { url: 'https://upload.test/signed', fullFilename: 'https://cdn.test/full.jpg' }
    })
    axiosClient.put.mockResolvedValueOnce({ status: 500, statusText: 'Server Error' })
    await expect(uploadPhoto('fail.jpg', new ArrayBuffer(1))).rejects.toThrow('Image provider error: Server Error')

    axiosClient.get.mockResolvedValueOnce({ data: {} })
    await expect(uploadPhoto('missing.jpg', new ArrayBuffer(1))).rejects.toThrow('Missing upload data')

    axiosClient.post.mockResolvedValueOnce({ status: 200 })
    await expect(deleteMediaFromStorage('photo one.jpg')).resolves.toBeUndefined()
    expect(axiosClient.post).toHaveBeenCalledWith(
      '/api/user/remove-media?filename=photo%20one.jpg',
      { headers: { 'Content-Type': 'application/json' } }
    )

    axiosClient.post.mockResolvedValueOnce({ status: 500 })
    await expect(deleteMediaFromStorage('broken.jpg')).rejects.toThrow('Local delete media api failed')
  })

  it('generates signed storage URLs and deletes bucket files', async () => {
    storageFile.getSignedUrl.mockResolvedValueOnce(['https://storage.test/signed'])
    await expect(getSignedUrlForUpload('climb.jpg')).resolves.toBe('https://storage.test/signed')
    expect(storageFile.getSignedUrl).toHaveBeenCalledWith({
      version: 'v4',
      action: 'write',
      expires: expect.any(Number)
    })

    storageFile.getSignedUrl.mockResolvedValueOnce([undefined])
    await expect(getSignedUrlForUpload('broken.jpg')).rejects.toThrow('Unable get signed url for uploading')

    storageFile.delete.mockResolvedValueOnce(undefined)
    await expect(deleteMediaFromBucket('climb.jpg')).resolves.toBeUndefined()
    expect(storageFile.delete).toHaveBeenCalled()
  })

  it('searches Typesense climbs and areas', async () => {
    searchMock.mockResolvedValueOnce({ found: 1 })
    await expect(typesenseSearch('half dome')).resolves.toEqual({ found: 1 })
    expect(typesenseInstance.collections).toHaveBeenCalledWith('climbs')
    expect(searchMock).toHaveBeenCalledWith(expect.objectContaining({
      q: 'half dome',
      query_by: 'climbName, climbDesc, fa, areaNames'
    }))

    searchMock.mockResolvedValueOnce({ hits: [{ document: { id: 'c1', climbName: 'Route' } }] })
    await expect(climbSearchByName('route')).resolves.toEqual([{ id: 'c1', climbName: 'Route' }])
    searchMock.mockResolvedValueOnce({})
    await expect(climbSearchByName('empty')).resolves.toEqual([])

    searchMock.mockResolvedValueOnce({ hits: [{ document: { id: 'a1', name: 'Yosemite' } }] })
    await expect(areaSearchByName('yosemite', [37.8, -119.5])).resolves.toEqual([
      { id: 'a1', name: 'Yosemite' }
    ])
    expect(searchMock).toHaveBeenLastCalledWith(expect.objectContaining({
      q: 'yosemite',
      filter_by: 'areaLatLng:(37.8, -119.5, 500 km)'
    }))
    searchMock.mockResolvedValueOnce({ hits: undefined })
    await expect(areaSearchByName('none', [0, 0])).resolves.toEqual([])
  })

  it('performs federated multi-search and reshapes area highlights', async () => {
    multiSearchPerform.mockResolvedValueOnce({
      results: [
        { hits: [{ document: { id: 'c1', climbName: 'Route' } }] },
        {
          hits: [
            {
              document: { id: 'a1', name: 'Yosemite', leaf: 'true' },
              highlights: [
                { field: 'name', indices: [0] },
                { field: 'pathTokens', indices: [2, 5] }
              ]
            },
            {
              document: { id: 'a2', name: 'California', leaf: 'false' },
              highlights: [{ field: 'name', indices: [0] }]
            }
          ]
        },
        { hits: [{ document: { id: 'c2', climbName: 'FA Route' } }] }
      ]
    })
    const result = await multiSearch('yosemite')
    expect(result.climbs).toEqual([{ id: 'c1', climbName: 'Route', type: 'climb' }])
    expect(result.areas).toHaveLength(2)
    expect(result.areas[0]).toMatchObject({ id: 'a1', highlightIndices: [2, 5], type: 'crag' })
    expect(result.areas[1]).toMatchObject({ id: 'a2', highlightIndices: [], type: 'area' })
    expect(result.fa).toEqual([{ id: 'c2', climbName: 'FA Route', type: 'climb' }])
    expect(multiSearchPerform).toHaveBeenCalledWith(
      expect.objectContaining({ searches: expect.any(Array) }),
      {}
    )

    multiSearchPerform.mockResolvedValueOnce({ results: [{}, {}, {}] })
    const emptyResult = await multiSearch('none')
    expect(emptyResult).toEqual({ climbs: [], areas: [], fa: [] })
  })

  it('fetches media feed server-side with error guards', async () => {
    const query = jest.fn().mockResolvedValueOnce({
      data: { getMediaForFeed: [{ mediaWithTags: [] }] }
    })
    mockedGetClient.mockReturnValue({ query })
    await expect(getMediaForFeedSC(20, 4)).resolves.toEqual([{ mediaWithTags: [] }])
    expect(query).toHaveBeenCalledWith(expect.objectContaining({
      variables: { maxUsers: 20, maxFiles: 4 },
      fetchPolicy: 'no-cache',
      context: { dynamicTag: 'home-feed' }
    }))

    const log = jest.spyOn(console, 'log').mockImplementation(() => {})
    query.mockResolvedValueOnce({ data: { getMediaForFeed: null } })
    await expect(getMediaForFeedSC(1, 1)).resolves.toEqual([])
    expect(log).toHaveBeenCalledWith('WARNING: getMediaForFeed() returns non-array data')

    query.mockRejectedValueOnce(new Error('feed failed'))
    await expect(getMediaForFeedSC(1, 1)).resolves.toEqual([])
    expect(log).toHaveBeenCalledWith('####### getMediaForFeed() error', expect.any(Error))
    log.mockRestore()
  })
})
