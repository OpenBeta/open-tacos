import { openCollectiveClient } from '../Client'
import { getSummaryReport } from '../opencollective'

jest.mock('../Client', () => ({
  openCollectiveClient: {
    query: jest.fn()
  }
}))

const queryMock = openCollectiveClient.query as jest.Mock

describe('getSummaryReport', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns raised total and unique non-null donors', async () => {
    queryMock.mockResolvedValue({
      data: {
        account: {
          stats: { totalNetAmountReceived: { value: 12345 } },
          members: {
            nodes: [
              { account: { id: 'donor-1', name: 'Alice' } },
              { account: { id: 'donor-1', name: 'Alice' } },
              { account: null },
              { account: { id: 'donor-2', name: 'Bob' } }
            ]
          }
        }
      }
    })

    const result = await getSummaryReport()

    expect(result.totalRaised).toBe(12345)
    expect(result.donors).toEqual([
      { account: { id: 'donor-1', name: 'Alice' } },
      { account: { id: 'donor-2', name: 'Bob' } }
    ])
    expect(queryMock).toHaveBeenCalledWith({
      query: expect.anything(),
      variables: { slug: 'openbeta' }
    })
  })
})
