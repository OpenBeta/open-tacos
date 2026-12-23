import { graphqlClient } from '../Client'
import { getArea, getChildAreasForBreadcrumbs } from '../getArea'

jest.mock('../Client', () => ({
  graphqlClient: {
    query: jest.fn()
  }
}))

const queryMock = graphqlClient.query as jest.Mock

describe('getArea helpers', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('fetches an area with dynamic cache tag and configurable fetch policy', async () => {
    const data = { area: { uuid: 'area-1' } }
    queryMock.mockResolvedValue({ data })

    await expect(getArea('area-1', 'cache-first')).resolves.toEqual(data)
    expect(queryMock).toHaveBeenCalledWith({
      query: expect.anything(),
      variables: { uuid: 'area-1' },
      context: { dynamicTag: 'areaId=area-1' },
      fetchPolicy: 'cache-first'
    })

    await getArea('area-1')
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({
      fetchPolicy: 'no-cache'
    }))
  })

  it('returns a null area when the query fails', async () => {
    queryMock.mockRejectedValue(new Error('network down'))

    await expect(getArea('area-1')).resolves.toEqual({ area: null })
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('fetches child areas for breadcrumbs', async () => {
    const areaWithChildren = { area: { uuid: 'area-1', children: [] } }
    queryMock.mockResolvedValue({ data: areaWithChildren })

    await expect(getChildAreasForBreadcrumbs('area-1', 'network-only'))
      .resolves.toEqual(areaWithChildren.area)
    expect(queryMock).toHaveBeenCalledWith({
      query: expect.anything(),
      variables: { uuid: 'area-1' },
      fetchPolicy: 'network-only'
    })
  })
})
