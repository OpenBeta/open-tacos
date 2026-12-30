import { getOperationAST, Kind, print } from 'graphql'
import { getClient } from '../ServerClient'
import { getAreaForEdit, getAreaPageRSC, getAreaRSC } from '../getAreaRSC'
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

  describe('getAreaForEdit', () => {
    it('fetches editable area fields without the media payload', async () => {
      const data = { area: { uuid: 'area-1', areaName: 'Yosemite' } }
      queryMock.mockResolvedValue({ data })

      await expect(getAreaForEdit('area-1')).resolves.toEqual(data)
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        variables: { uuid: 'area-1' },
        context: { dynamicTag: 'areaId=area-1' },
        fetchPolicy: 'no-cache'
      })

      const queryText = queryMock.mock.calls[0][0].query.loc?.source.body ?? ''
      expect(queryText).toContain('fragment AreaFields')
      expect(queryText).not.toMatch(/\bmedia\s*\{/)
    })

    it('propagates transient API failures instead of returning a null area', async () => {
      queryMock.mockRejectedValue(new Error('API timeout'))

      await expect(getAreaForEdit('area-1')).rejects.toThrow('API timeout')
    })
  })

  describe('getAreaPageRSC', () => {
    it('queries only a paginated media preview and maps media plus total count', async () => {
      const media = [
        { id: 'media-1', mediaUrl: '/img1.jpg' },
        { id: 'media-2', mediaUrl: '/img2.jpg' }
      ]
      const data = {
        area: {
          uuid: 'area-1',
          areaName: 'USA',
          mediaPagination: {
            mediaConnection: {
              edges: media.map(node => ({ node })),
              pageInfo: {
                totalItems: 3261,
                hasNextPage: true
              }
            }
          }
        }
      }
      queryMock.mockResolvedValue({ data })

      const result = await getAreaPageRSC('area-1', 'force-cache')

      expect(result).toEqual({
        area: {
          uuid: 'area-1',
          areaName: 'USA',
          media
        },
        mediaTotalCount: 3261
      })
      expect(queryMock).toHaveBeenCalledWith({
        query: expect.anything(),
        variables: { uuid: 'area-1' },
        context: { dynamicTag: 'areaId=area-1' },
        fetchPolicy: 'force-cache'
      })

      const queryText = queryMock.mock.calls[0][0].query.loc?.source.body ?? ''
      expect(queryText).toContain('mediaPagination(input: { first: 5 })')
      expect(queryText).toContain('totalItems')
      expect(queryText).not.toMatch(/\bmedia\s*\{/)
    })

    it('falls back to the preview length when totalItems is missing', async () => {
      queryMock.mockResolvedValue({
        data: {
          area: {
            uuid: 'area-1',
            mediaPagination: {
              mediaConnection: {
                edges: [{ node: { id: 'media-1' } }]
              }
            }
          }
        }
      })

      await expect(getAreaPageRSC('area-1')).resolves.toEqual({
        area: { uuid: 'area-1', media: [{ id: 'media-1' }] },
        mediaTotalCount: 1
      })
    })

    it('returns an empty result for null areas, missing pagination and failures', async () => {
      queryMock.mockResolvedValueOnce({ data: { area: null } })
      await expect(getAreaPageRSC('area-1')).resolves.toEqual({ area: null, mediaTotalCount: 0 })

      queryMock.mockResolvedValueOnce({ data: { area: { uuid: 'area-1' } } })
      await expect(getAreaPageRSC('area-1')).resolves.toEqual({
        area: { uuid: 'area-1', media: [] },
        mediaTotalCount: 0
      })

      queryMock.mockRejectedValueOnce(new Error('network down'))
      await expect(getAreaPageRSC('area-1')).resolves.toEqual({ area: null, mediaTotalCount: 0 })
      expect(consoleErrorSpy).toHaveBeenCalled()
    })
  })

  describe('getClimbByIdRSC', () => {
    it('requests pitch details on the main climb and returns them intact', async () => {
      const pitch = {
        id: 'pitch-1',
        parentId: 'climb-1',
        pitchNumber: 1,
        grades: { yds: '5.9' },
        type: { trad: true },
        length: 30,
        boltsCount: 0,
        description: 'Follow the crack.'
      }
      const climb = { id: 'climb-1', pitches: [pitch, null] }
      queryMock.mockResolvedValue({ data: { climb } })

      await expect(getClimbByIdRSC(climb.id)).resolves.toEqual(climb)

      const operation = getOperationAST(queryMock.mock.calls[0][0].query)
      const root = operation?.selectionSet.selections[0]
      if (root?.kind !== Kind.FIELD || root.name.value !== 'climb') throw new Error('Expected a climb query')
      const pitches = root.selectionSet?.selections.find(field => field.kind === Kind.FIELD && field.name.value === 'pitches')
      if (pitches?.kind !== Kind.FIELD) throw new Error('Missing climb.pitches selection')
      const fields = pitches.selectionSet?.selections.map(field => print(field).replace(/\s+/g, ' '))
      expect(fields).toEqual(expect.arrayContaining([
        'id', 'parentId', 'pitchNumber', 'grades { ...ClimbDisciplineFields }',
        'type { ...ClimbTypeFields }', 'length', 'boltsCount', 'description'
      ]))
    })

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
