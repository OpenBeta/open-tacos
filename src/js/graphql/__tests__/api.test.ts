import { graphqlClient } from '../Client'
import {
  getAllCountries,
  getAreaByUUID,
  getCragDetailsNear,
  getTicksByUser,
  getTicksByUserAndClimb,
  getUserMedia
} from '../api'
import { TickType } from '../../types'

jest.mock('../Client', () => ({
  graphqlClient: {
    query: jest.fn(),
    readFragment: jest.fn()
  }
}))

const queryMock = graphqlClient.query as jest.Mock
const readFragmentMock = graphqlClient.readFragment as jest.Mock

const makeTick = (id: string): TickType => ({ _id: id } as unknown as TickType)

describe('graphql api helpers', () => {
  let consoleLogSpy: jest.SpyInstance
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
    consoleErrorSpy.mockRestore()
  })

  describe('getCragDetailsNear', () => {
    it('queries crags near a point and flattens grouped results', async () => {
      const crags = [{ uuid: 'a' }, { uuid: 'b' }, { uuid: 'c' }]
      queryMock.mockResolvedValue({
        data: {
          cragsNear: [
            { crags: [crags[0], crags[1]] },
            { crags: [crags[2]] }
          ]
        }
      })

      const result = await getCragDetailsNear('place-1', [-122.1, 45.2], [0, 16000], true)

      expect(result).toEqual({ data: crags, placeId: 'place-1' })
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        fetchPolicy: 'cache-first',
        variables: {
          lng: -122.1,
          lat: 45.2,
          placeId: 'place-1',
          minDistance: 0,
          maxDistance: 16000,
          includeCrags: true
        }
      })
    })

    it('uses defaults and returns an API error object on query failure', async () => {
      queryMock.mockRejectedValue(new Error('network down'))

      const result = await getCragDetailsNear(undefined as any, [0, 0], [1, 2])

      expect(queryMock).toHaveBeenCalledWith(expect.objectContaining({
        variables: expect.objectContaining({
          placeId: 'unspecified',
          includeCrags: false
        })
      }))
      expect(result).toEqual({ data: [], error: 'API error', placeId: undefined })
      expect(consoleLogSpy).toHaveBeenCalled()
    })
  })

  describe('getAreaByUUID', () => {
    it('returns the matching fragment from the cache', () => {
      const area = { uuid: 'area-1' }
      readFragmentMock.mockReturnValue(area)

      expect(getAreaByUUID('area-1')).toEqual(area)
      expect(readFragmentMock).toHaveBeenCalledWith({
        id: 'Area:{"uuid":"area-1"}',
        fragment: expect.anything()
      })
    })

    it('returns null for a cache miss or read error', () => {
      readFragmentMock.mockReturnValueOnce(null)
      expect(getAreaByUUID('missing')).toBeNull()

      readFragmentMock.mockImplementationOnce(() => {
        throw new Error('cache error')
      })
      expect(getAreaByUUID('broken')).toBeNull()
      expect(consoleLogSpy).toHaveBeenCalled()
    })
  })

  describe('tick queries', () => {
    it('returns ticks for a user and climb, or an empty array on failure/non-array', async () => {
      const ticks = [makeTick('t1')]
      queryMock.mockResolvedValueOnce({ data: { userTicksByClimbId: ticks } })

      await expect(getTicksByUserAndClimb('climb-1', 'user-1')).resolves.toEqual(ticks)
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        variables: { climbId: 'climb-1', userId: 'user-1' },
        fetchPolicy: 'no-cache'
      })

      queryMock.mockResolvedValueOnce({ data: {} })
      await expect(getTicksByUserAndClimb('climb-1', 'user-1')).resolves.toEqual([])

      queryMock.mockRejectedValueOnce(new Error('network down'))
      await expect(getTicksByUserAndClimb('climb-1', 'user-1')).resolves.toEqual([])
      expect(consoleErrorSpy).toHaveBeenCalled()
    })

    it('paginates all ticks for a user across 500-item batches', async () => {
      const page1 = Array.from({ length: 500 }, (_, index) => makeTick(`p1-${index}`))
      const page2 = [makeTick('p2-0'), makeTick('p2-1')]
      queryMock
        .mockResolvedValueOnce({ data: { userTicks: page1 } })
        .mockResolvedValueOnce({ data: { userTicks: page2 } })

      const result = await getTicksByUser({ username: 'climber_1' })

      expect(result).toHaveLength(502)
      expect(queryMock).toHaveBeenNthCalledWith(1, {
        query: expect.anything(),
        variables: { username: 'climber_1', limit: 500, offset: 0 },
        fetchPolicy: 'no-cache'
      })
      expect(queryMock).toHaveBeenNthCalledWith(2, {
        query: expect.anything(),
        variables: { username: 'climber_1', limit: 500, offset: 500 },
        fetchPolicy: 'no-cache'
      })
    })

    it('stops on an empty page and returns ticks collected before an error', async () => {
      queryMock.mockResolvedValueOnce({ data: { userTicks: [] } })
      await expect(getTicksByUser({ userId: 'user-1' })).resolves.toEqual([])

      const page = Array.from({ length: 500 }, (_, index) => makeTick(`p-${index}`))
      queryMock
        .mockReset()
        .mockResolvedValueOnce({ data: { userTicks: page } })
        .mockRejectedValueOnce(new Error('network down'))

      const partial = await getTicksByUser({ userId: 'user-1' })
      expect(partial).toHaveLength(500)
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error fetching ticks by user', expect.any(Error))
    })
  })

  describe('countries and media queries', () => {
    it('returns all countries when the response is an array, otherwise empty', async () => {
      const countries = [{ areaName: 'USA' }]
      queryMock.mockResolvedValueOnce({ data: { countries } })
      await expect(getAllCountries()).resolves.toEqual(countries)

      queryMock.mockResolvedValueOnce({ data: {} })
      await expect(getAllCountries()).resolves.toEqual([])

      queryMock.mockRejectedValueOnce(new Error('network down'))
      await expect(getAllCountries()).resolves.toEqual([])
      expect(consoleErrorSpy).toHaveBeenCalled()
    })

    it('fetches user media with configurable max files', async () => {
      const media = [{ id: 'media-1' }]
      queryMock.mockResolvedValue({ data: { getUserMedia: media } })

      await expect(getUserMedia('user-1', 5)).resolves.toEqual(media)
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        variables: { userUuid: 'user-1', maxFiles: 5 },
        fetchPolicy: 'no-cache'
      })

      await getUserMedia('user-1')
      expect(queryMock).toHaveBeenLastCalledWith({
        query: expect.anything(),
        variables: { userUuid: 'user-1', maxFiles: 1000 },
        fetchPolicy: 'no-cache'
      })
    })
  })
})
