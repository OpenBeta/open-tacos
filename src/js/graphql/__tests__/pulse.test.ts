import { graphqlClient } from '../Client'
import { getTagsLeaderboard } from '../pulse'

jest.mock('../Client', () => ({
  graphqlClient: {
    query: jest.fn()
  }
}))

const queryMock = graphqlClient.query as jest.Mock

describe('getTagsLeaderboard', () => {
  it('returns the tags leaderboard data from GraphQL', async () => {
    const leaderboard = { allTime: { totalMediaWithTags: 5, byUsers: [] } }
    queryMock.mockResolvedValue({ data: { getTagsLeaderboard: leaderboard } })

    await expect(getTagsLeaderboard()).resolves.toEqual(leaderboard)
    expect(queryMock).toHaveBeenCalledWith({
      query: expect.anything()
    })
  })
})
