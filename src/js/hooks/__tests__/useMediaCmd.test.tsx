import { renderHook } from '@testing-library/react'
import { useLazyQuery, useMutation } from '@apollo/client'
import { toast } from 'react-toastify'
import { TagTargetType } from '../../types'
import { deleteMediaFromStorage } from '../../userApi/media'
import {
  invalidateAreaPageCache,
  invalidateClimbPageCache,
  invalidateHomePageCache
} from '../../utils'
import useMediaCmd, { invalidateAncestorPagesWithEntity } from '../useMediaCmd'

const mockGallery = {
  addToFront: jest.fn(),
  updateOne: jest.fn(),
  delete: jest.fn()
}

jest.mock('@apollo/client', () => ({
  useLazyQuery: jest.fn(),
  useMutation: jest.fn()
}))

jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn()
  }
}))

jest.mock('../../stores/useUserGalleryStore', () => ({
  __esModule: true,
  useUserGalleryStore: (selector: (state: any) => any) => selector(mockGallery)
}))

jest.mock('../../userApi/media', () => ({
  deleteMediaFromStorage: jest.fn()
}))

jest.mock('../../utils', () => ({
  invalidateAreaPageCache: jest.fn().mockResolvedValue(undefined),
  invalidateClimbPageCache: jest.fn().mockResolvedValue(undefined),
  invalidateHomePageCache: jest.fn().mockResolvedValue(undefined)
}))

jest.mock('../../graphql/Client', () => ({
  graphqlClient: { mocked: true }
}))

jest.mock('../../graphql/gql/tags', () => ({
  QUERY_USER_MEDIA: 'QUERY_USER_MEDIA',
  QUERY_MEDIA_BY_ID: 'QUERY_MEDIA_BY_ID',
  MUTATION_ADD_ENTITY_TAG: 'MUTATION_ADD_ENTITY_TAG',
  MUTATION_REMOVE_ENTITY_TAG: 'MUTATION_REMOVE_ENTITY_TAG'
}))

jest.mock('../../graphql/gql/media', () => ({
  MUTATION_ADD_MEDIA_OBJECTS: 'MUTATION_ADD_MEDIA_OBJECTS',
  MUTATION_DELETE_ONE_MEDIA_OBJECT: 'MUTATION_DELETE_ONE_MEDIA_OBJECT',
  MUTATION_UPDATE_MEDIA_OBJECT: 'MUTATION_UPDATE_MEDIA_OBJECT'
}))

const mockedUseLazyQuery = useLazyQuery as jest.Mock
const mockedUseMutation = useMutation as jest.Mock
const mockedToast = toast as unknown as { success: jest.Mock, error: jest.Mock }
const mockedDeleteFromStorage = deleteMediaFromStorage as jest.Mock
const mockedInvalidateArea = invalidateAreaPageCache as jest.Mock
const mockedInvalidateClimb = invalidateClimbPageCache as jest.Mock
const mockedInvalidateHome = invalidateHomePageCache as jest.Mock

describe('useMediaCmd', () => {
  let fetchMoreMediaGQL: jest.Mock
  let getMediaByIdGQL: jest.Mock
  let addMediaObjects: jest.Mock
  let deleteOneMediaObject: jest.Mock
  let updateMediaObject: jest.Mock
  let addEntityTagGQL: jest.Mock
  let removeEntityTagGQL: jest.Mock
  let consoleErrorSpy: jest.SpyInstance
  let consoleLogSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    fetchMoreMediaGQL = jest.fn()
    getMediaByIdGQL = jest.fn().mockResolvedValue({ data: { media: null } })
    addMediaObjects = jest.fn()
    deleteOneMediaObject = jest.fn()
    updateMediaObject = jest.fn()
    addEntityTagGQL = jest.fn()
    removeEntityTagGQL = jest.fn()
    mockedDeleteFromStorage.mockReset().mockResolvedValue(undefined)
    mockedInvalidateArea.mockReset().mockResolvedValue(undefined)
    mockedInvalidateClimb.mockReset().mockResolvedValue(undefined)
    mockedInvalidateHome.mockReset().mockResolvedValue(undefined)
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})

    let lazyCount = 0
    mockedUseLazyQuery.mockImplementation(() => {
      lazyCount += 1
      return lazyCount % 2 === 1 ? [fetchMoreMediaGQL] : [getMediaByIdGQL]
    })
    let mutationCount = 0
    mockedUseMutation.mockImplementation(() => {
      mutationCount += 1
      switch ((mutationCount - 1) % 5) {
        case 0: return [addMediaObjects]
        case 1: return [deleteOneMediaObject]
        case 2: return [updateMediaObject]
        case 3: return [addEntityTagGQL]
        default: return [removeEntityTagGQL]
      }
    })
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
    consoleLogSpy.mockRestore()
  })

  it('fetches more media forward and handles errors', async () => {
    const connection = { edges: [], pageInfo: { hasNextPage: false, endCursor: '' } }
    fetchMoreMediaGQL.mockResolvedValue({
      data: { getUserMediaPagination: { mediaConnection: connection } }
    })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.fetchMoreMediaForward({ userUuid: 'user-1' })).resolves.toBe(connection)
    expect(fetchMoreMediaGQL).toHaveBeenCalledWith({
      variables: { userUuid: 'user-1', first: 6, after: undefined }
    })

    fetchMoreMediaGQL.mockResolvedValueOnce({ error: { message: 'fetch failed' } })
    await expect(result.current.fetchMoreMediaForward({ userUuid: 'user-1', first: 2, after: 'cursor' }))
      .resolves.toBeNull()
    expect(mockedToast.error).toHaveBeenCalledWith('fetch failed')

    fetchMoreMediaGQL.mockRejectedValueOnce(new Error('network'))
    await expect(result.current.fetchMoreMediaForward({ userUuid: 'user-1' })).resolves.toBeNull()
  })

  it('gets media by id and handles GraphQL and thrown errors', async () => {
    const media = { id: 'media-1', mediaUrl: '/a.jpg' }
    getMediaByIdGQL.mockResolvedValueOnce({ data: { media } })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.getMediaById('media-1')).resolves.toBe(media)
    expect(getMediaByIdGQL).toHaveBeenCalledWith({ variables: { id: 'media-1' } })

    getMediaByIdGQL.mockResolvedValueOnce({ error: { message: 'fail' } })
    await expect(result.current.getMediaById('media-1')).resolves.toBeNull()
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error. Please try again.')

    getMediaByIdGQL.mockRejectedValueOnce(new Error('network'))
    await expect(result.current.getMediaById('media-1')).resolves.toBeNull()
  })

  it('adds media objects, updates gallery store and handles errors', async () => {
    const mediaList = [{ userUuid: 'user-1', mediaUrl: '/a.jpg' }]
    const media = { id: 'media-1', mediaUrl: '/a.jpg' }
    addMediaObjects.mockResolvedValue({ data: { addMediaObjects: [media] } })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.addMediaObjectsCmd(mediaList as any, 'token-1'))
      .resolves.toEqual([media])
    expect(addMediaObjects).toHaveBeenCalledWith({
      variables: { mediaList },
      context: { headers: { authorization: 'Bearer token-1' } }
    })
    expect(getMediaByIdGQL).toHaveBeenCalledWith({ variables: { id: 'media-1' } })
    expect(mockGallery.addToFront).toHaveBeenCalledWith({
      edges: [{ node: media, cursor: '' }],
      pageInfo: { hasNextPage: true, endCursor: '' }
    })

    addMediaObjects.mockResolvedValueOnce({ errors: [{ message: 'bad media' }] })
    await expect(result.current.addMediaObjectsCmd(mediaList as any, 'token-1')).resolves.toBeNull()
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('throws/rejects when a mutation requiring auth is called without a jwt token', async () => {
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.addMediaObjectsCmd([], undefined))
      .rejects.toThrow('Auth token should be defined')
  })

  it('deletes a media object from backend, storage and gallery store', async () => {
    deleteOneMediaObject.mockResolvedValue({ data: { deleteOneMediaObject: true } })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.deleteOneMediaObjectCmd('media-1', '/a.jpg', 'token-1'))
      .resolves.toBe(true)
    expect(deleteOneMediaObject).toHaveBeenCalledWith({
      variables: { mediaId: 'media-1' },
      context: { headers: { authorization: 'Bearer token-1' } }
    })
    expect(mockedDeleteFromStorage).toHaveBeenCalledWith('/a.jpg')
    expect(mockGallery.delete).toHaveBeenCalledWith('media-1')
    expect(mockedToast.success).toHaveBeenCalledWith('Photo deleted.')
  })

  it('handles media delete API and storage failures', async () => {
    deleteOneMediaObject.mockResolvedValue({ errors: [{ message: 'nope' }] })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.deleteOneMediaObjectCmd('media-1', '/a.jpg', 'token-1'))
      .resolves.toBe(false)
    expect(mockedToast.error).toHaveBeenCalledWith('Cannot delete media. Please try again.')
    expect(mockedDeleteFromStorage).not.toHaveBeenCalled()

    deleteOneMediaObject.mockResolvedValue({ data: { deleteOneMediaObject: true } })
    mockedDeleteFromStorage.mockRejectedValue(new Error('storage down'))
    await expect(result.current.deleteOneMediaObjectCmd('media-1', '/a.jpg', 'token-1'))
      .resolves.toBe(false)
  })

  it('adds entity tags, updates gallery media and invalidates ancestor pages', async () => {
    const media = { id: 'media-1', mediaUrl: '/a.jpg' }
    addEntityTagGQL.mockResolvedValue({
      data: { addEntityTag: { ancestors: 'anc-1,anc-2' } }
    })
    getMediaByIdGQL.mockResolvedValue({ data: { media } })
    const { result } = renderHook(() => useMediaCmd())

    const args = { mediaId: 'media-1', entityId: 'climb-1', entityType: TagTargetType.climb }
    await expect(result.current.addEntityTagCmd(args as any, 'token-1'))
      .resolves.toEqual([{ ancestors: 'anc-1,anc-2' }, media])
    expect(addEntityTagGQL).toHaveBeenCalledWith({
      variables: args,
      context: { headers: { authorization: 'Bearer token-1' } }
    })
    expect(mockedToast.success).toHaveBeenCalledWith('Tag added 🎉')
    expect(mockGallery.updateOne).toHaveBeenCalledWith(media)
    expect(mockedInvalidateClimb).toHaveBeenCalledWith('climb-1')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('anc-1')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('anc-2')
    expect(mockedInvalidateHome).toHaveBeenCalled()
  })

  it('handles entity tag add API errors and thrown errors', async () => {
    addEntityTagGQL.mockResolvedValueOnce({ errors: [{ message: 'bad tag' }] })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.addEntityTagCmd({
      mediaId: 'media-1',
      entityId: 'area-1',
      entityType: TagTargetType.area
    } as any, 'token-1')).resolves.toEqual([null, null])
    expect(mockedToast.error).toHaveBeenCalledWith('bad tag')

    addEntityTagGQL.mockResolvedValueOnce({ errors: [{}] })
    await expect(result.current.addEntityTagCmd({
      mediaId: 'media-1',
      entityId: 'area-1',
      entityType: TagTargetType.area
    } as any, 'token-1')).resolves.toEqual([null, null])
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error')

    addEntityTagGQL.mockRejectedValueOnce(new Error('network'))
    await expect(result.current.addEntityTagCmd({
      mediaId: 'media-1',
      entityId: 'area-1',
      entityType: TagTargetType.area
    } as any, 'token-1')).resolves.toEqual([null, null])
  })

  it('removes entity tags and invalidates area ancestors', async () => {
    const media = { id: 'media-1', mediaUrl: '/a.jpg' }
    removeEntityTagGQL.mockResolvedValue({ data: { removeEntityTag: true } })
    getMediaByIdGQL.mockResolvedValue({ data: { media } })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.removeEntityTagCmd({
      mediaId: 'media-1',
      tagId: 'tag-1',
      entityId: 'area-1',
      entityType: TagTargetType.area,
      ancestorList: ['anc-1']
    }, 'token-1')).resolves.toEqual([true, media])
    expect(removeEntityTagGQL).toHaveBeenCalledWith({
      variables: { mediaId: 'media-1', tagId: 'tag-1' },
      context: { headers: { authorization: 'Bearer token-1' } }
    })
    expect(mockedToast.success).toHaveBeenCalledWith('Tag removed.')
    expect(mockGallery.updateOne).toHaveBeenCalledWith(media)
    expect(mockedInvalidateArea).toHaveBeenCalledWith('anc-1')
    expect(mockedInvalidateClimb).not.toHaveBeenCalled()
    expect(mockedInvalidateHome).toHaveBeenCalled()
  })

  it('handles entity tag removal errors and exceptions', async () => {
    removeEntityTagGQL.mockResolvedValueOnce({ errors: [{ message: 'cannot remove' }] })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.removeEntityTagCmd({
      mediaId: 'media-1',
      tagId: 'tag-1',
      entityId: 'area-1',
      entityType: TagTargetType.area,
      ancestorList: []
    }, 'token-1')).resolves.toEqual([false, null])
    expect(mockedToast.error).toHaveBeenCalled()

    removeEntityTagGQL.mockRejectedValueOnce(new Error('network'))
    await expect(result.current.removeEntityTagCmd({
      mediaId: 'media-1',
      tagId: 'tag-1',
      entityId: 'area-1',
      entityType: TagTargetType.area,
      ancestorList: []
    }, 'token-1')).resolves.toEqual([false, null])
  })

  it('updates a media description and refreshes the gallery store', async () => {
    const media = { id: 'media-1', mediaUrl: '/a.jpg', description: 'South face' }
    updateMediaObject.mockResolvedValue({ data: { updateMediaObject: media } })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.updateMediaObjectCmd({
      mediaId: 'media-1',
      description: 'South face'
    }, 'token-1')).resolves.toEqual(media)
    expect(updateMediaObject).toHaveBeenCalledWith({
      variables: { mediaId: 'media-1', description: 'South face' },
      context: { headers: { authorization: 'Bearer token-1' } }
    })
    expect(mockGallery.updateOne).toHaveBeenCalledWith(media)
    expect(mockedToast.success).toHaveBeenCalledWith('Photo description updated.')
  })

  it('clears a media description by sending null', async () => {
    const media = { id: 'media-1', mediaUrl: '/a.jpg', description: null }
    updateMediaObject.mockResolvedValue({ data: { updateMediaObject: media } })
    const { result } = renderHook(() => useMediaCmd())

    await expect(result.current.updateMediaObjectCmd({
      mediaId: 'media-1',
      description: null
    }, 'token-1')).resolves.toEqual(media)
    expect(updateMediaObject).toHaveBeenCalledWith({
      variables: { mediaId: 'media-1', description: null },
      context: { headers: { authorization: 'Bearer token-1' } }
    })
  })

  it('handles media description API errors, thrown errors and missing auth', async () => {
    const { result } = renderHook(() => useMediaCmd())

    updateMediaObject.mockResolvedValueOnce({ errors: [{ message: 'Not allowed' }] })
    await expect(result.current.updateMediaObjectCmd({
      mediaId: 'media-1',
      description: 'x'
    }, 'token-1')).resolves.toBeNull()
    expect(mockedToast.error).toHaveBeenCalledWith('Not allowed')

    updateMediaObject.mockResolvedValueOnce({ errors: [{}] })
    await expect(result.current.updateMediaObjectCmd({
      mediaId: 'media-1',
      description: 'x'
    }, 'token-1')).resolves.toBeNull()
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error')

    updateMediaObject.mockRejectedValueOnce(new Error('network'))
    await expect(result.current.updateMediaObjectCmd({
      mediaId: 'media-1',
      description: 'x'
    }, 'token-1')).resolves.toBeNull()
    expect(mockedToast.error).toHaveBeenCalledWith('Cannot update photo description. Please try again.')

    await expect(result.current.updateMediaObjectCmd({
      mediaId: 'media-1',
      description: 'x'
    }, undefined)).resolves.toBeNull()
  })

  it('invalidateAncestorPagesWithEntity invalidates climb/area/home caches', async () => {
    await invalidateAncestorPagesWithEntity({
      entityId: 'climb-1',
      entityType: TagTargetType.climb,
      ancestorList: ['anc-1', 'anc-2']
    })
    expect(mockedInvalidateClimb).toHaveBeenCalledWith('climb-1')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('anc-1')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('anc-2')
    expect(mockedInvalidateHome).toHaveBeenCalled()

    mockedInvalidateClimb.mockClear()
    await invalidateAncestorPagesWithEntity({
      entityId: 'area-1',
      entityType: TagTargetType.area,
      ancestorList: []
    })
    expect(mockedInvalidateClimb).not.toHaveBeenCalled()
    expect(mockedInvalidateHome).toHaveBeenCalledTimes(2)
  })
})
