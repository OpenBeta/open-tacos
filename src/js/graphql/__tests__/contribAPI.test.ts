import { getClient } from '../ServerClient'
import { getChangeHistoryServerSide } from '../contribAPI'

jest.mock('../ServerClient', () => ({
  getClient: jest.fn()
}))

const mockedGetClient = getClient as jest.Mock

describe('getChangeHistoryServerSide', () => {
  let queryMock: jest.Mock
  let consoleLogSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    queryMock = jest.fn()
    mockedGetClient.mockReturnValue({ query: queryMock })
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
  })

  it('returns at most 20 recent history records', async () => {
    const history = Array.from({ length: 25 }, (_, index) => ({ id: `change-${index}` }))
    queryMock.mockResolvedValue({ data: { getChangeHistory: history } })

    const result = await getChangeHistoryServerSide()

    expect(result).toHaveLength(20)
    expect(result[0]).toEqual({ id: 'change-0' })
    expect(queryMock).toHaveBeenCalledWith({
      query: expect.anything(),
      fetchPolicy: 'no-cache'
    })
  })

  it('returns an empty array for non-array data', async () => {
    queryMock.mockResolvedValue({ data: { getChangeHistory: null } })

    await expect(getChangeHistoryServerSide()).resolves.toEqual([])
    expect(consoleLogSpy).toHaveBeenCalledWith('WARNING: getChangeHistory() returns non-array data')
  })

  it('returns an empty array when the query fails', async () => {
    queryMock.mockRejectedValue(new Error('network down'))

    await expect(getChangeHistoryServerSide()).resolves.toEqual([])
    expect(consoleLogSpy).toHaveBeenCalledWith('getChangeHistory() error', expect.any(Error))
  })
})
