import { getClient } from '../ServerClient'
import { getAreaRSC } from '../getAreaRSC'
import { getClimbByIdRSC } from '../getClimbRSC'

jest.mock('../ServerClient', () => ({
  getClient: jest.fn()
}))

const mockedGetClient = getClient as jest.Mock

describe('Server Component GraphQL helpers', () => {
  let queryMock: jest.Mock
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    queryMock = jest.fn()
    mockedGetClient.mockReturnValue({ query: queryMock })
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  describe('getAreaRSC', () => {
    it('fetches an area with dynamic tag context', async () => {
      const data = { area: { uuid: 'area-1' } }
      queryMock.mockResolvedValue({ data })

      await expect(getAreaRSC('area-1', 'force-cache')).resolves.toEqual(data)
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        variables: { uuid: 'area-1' },
        context: { dynamicTag: 'areaId=area-1' },
        fetchPolicy: 'force-cache'
      })
    })

    it('returns a null area on failure', async () => {
      queryMock.mockRejectedValue(new Error('network down'))

      await expect(getAreaRSC('area-1')).resolves.toEqual({ area: null })
      expect(consoleErrorSpy).toHaveBeenCalled()
    })
  })

  describe('getClimbByIdRSC', () => {
    it('fetches a climb with dynamic tag context', async () => {
      const climb = { id: 'climb-1', name: 'Classic Route' }
      queryMock.mockResolvedValue({ data: { climb } })

      await expect(getClimbByIdRSC('climb-1')).resolves.toEqual(climb)
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        variables: { id: 'climb-1' },
        context: { dynamicTag: 'climbId=climb-1' },
        fetchPolicy: 'no-cache'
      })
    })

    it('throws when the query fails', async () => {
      queryMock.mockRejectedValue(new Error('network down'))

      await expect(getClimbByIdRSC('climb-1')).rejects.toThrow()
    })
  })
})
