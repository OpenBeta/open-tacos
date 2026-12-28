import { renderHookWithIntl as renderHook } from '@/tests/renderWithIntl'
import { useMutation } from '@apollo/client'
import { toast } from 'react-toastify'
import { invalidateAreaPageCache, invalidateClimbPageCache } from '../../utils'
import useUpdateClimbsCmd from '../useUpdateClimbsCmd'

jest.mock('@apollo/client', () => ({
  useMutation: jest.fn()
}))

jest.mock('react-toastify', () => {
  const toast = jest.fn()
  toast.error = jest.fn()
  toast.info = jest.fn()
  return { toast }
})

jest.mock('../../graphql/Client', () => ({
  graphqlClient: {}
}))

jest.mock('../../graphql/gql/contribs', () => ({
  MUTATION_UPDATE_CLIMBS: 'MUTATION_UPDATE_CLIMBS',
  MUTATION_DELETE_CLIMBS: 'MUTATION_DELETE_CLIMBS'
}))

jest.mock('../../utils', () => ({
  invalidateAreaPageCache: jest.fn().mockResolvedValue(undefined),
  invalidateClimbPageCache: jest.fn().mockResolvedValue(undefined)
}))

const mockedUseMutation = useMutation as jest.Mock
const mockedToast = toast as unknown as jest.Mock & { error: jest.Mock, info: jest.Mock }
const mockedInvalidateArea = invalidateAreaPageCache as jest.Mock
const mockedInvalidateClimb = invalidateClimbPageCache as jest.Mock

describe('useUpdateClimbsCmd', () => {
  let updateClimbsApi: jest.Mock
  let deleteClimbsApi: jest.Mock
  let onUpdateCompleted: jest.Mock
  let onUpdateError: jest.Mock
  let onDeleteCompleted: jest.Mock
  let onDeleteError: jest.Mock

  beforeEach(() => {
    updateClimbsApi = jest.fn()
    deleteClimbsApi = jest.fn()
    onUpdateCompleted = jest.fn()
    onUpdateError = jest.fn()
    onDeleteCompleted = jest.fn()
    onDeleteError = jest.fn()
    mockedToast.mockReset()
    mockedToast.error.mockReset()
    mockedToast.info.mockReset()
    mockedInvalidateArea.mockReset().mockResolvedValue(undefined)
    mockedInvalidateClimb.mockReset().mockResolvedValue(undefined)
    mockedUseMutation.mockReset()
    mockedUseMutation
      .mockReturnValueOnce([updateClimbsApi])
      .mockReturnValueOnce([deleteClimbsApi])
  })

  function setup (): ReturnType<typeof renderHook<ReturnType<typeof useUpdateClimbsCmd>, unknown>> {
    return renderHook(() => useUpdateClimbsCmd({
      parentId: 'parent-1',
      accessToken: 'access-token',
      onUpdateCompleted,
      onUpdateError,
      onDeleteCompleted,
      onDeleteError
    }))
  }

  it('shows a toast when there are no climb changes to submit', async () => {
    const { result } = setup()

    await result.current.updateClimbCmd({ parentId: 'parent-1', changes: [] } as any)

    expect(mockedToast).toHaveBeenCalledWith('Nothing to submit.  Please check your input.')
    expect(updateClimbsApi).not.toHaveBeenCalled()
  })

  it('updates climbs, invalidates caches and calls completion callbacks', async () => {
    const data = { updateClimbs: [{ id: 'climb-1' }, { id: 'climb-2' }] }
    updateClimbsApi.mockResolvedValue({ data })
    const { result } = setup()
    const input = { parentId: 'parent-1', changes: [{ id: '1' }] } as any

    await result.current.updateClimbCmd(input)

    expect(updateClimbsApi).toHaveBeenCalledWith({
      variables: { input },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(mockedInvalidateClimb).toHaveBeenCalledWith('climb-1')
    expect(mockedInvalidateClimb).toHaveBeenCalledWith('climb-2')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('parent-1')
    expect(mockedToast).toHaveBeenCalledWith('Climbs updated ✨')
    expect(onUpdateCompleted).toHaveBeenCalledWith(data)
  })

  it('handles null or malformed climb entries without failing invalidation', async () => {
    const data = { updateClimbs: [{ id: 'climb-1' }, null, {}, { id: 42 }] as any }
    updateClimbsApi.mockResolvedValue({ data })
    const { result } = setup()

    await result.current.updateClimbCmd({ parentId: 'parent-1', changes: [{ id: '1' }] } as any)

    expect(mockedInvalidateClimb).toHaveBeenCalledTimes(1)
    expect(mockedInvalidateClimb).toHaveBeenCalledWith('climb-1')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('parent-1')
    expect(mockedToast).toHaveBeenCalledWith('Climbs updated ✨')
  })

  it('handles a null updateClimbs response by invalidating only the parent area', async () => {
    updateClimbsApi.mockResolvedValue({ data: { updateClimbs: null } })
    const { result } = setup()

    await result.current.updateClimbCmd({ parentId: 'parent-1', changes: [{ id: '1' }] } as any)

    expect(mockedInvalidateClimb).not.toHaveBeenCalled()
    expect(mockedInvalidateArea).toHaveBeenCalledWith('parent-1')
    expect(mockedToast).toHaveBeenCalledWith('Climbs updated ✨')
  })

  it('waits for cache invalidation before resolving the update', async () => {
    updateClimbsApi.mockResolvedValue({ data: { updateClimbs: [{ id: 'climb-1' }] } })
    let resolveInvalidation!: () => void
    mockedInvalidateClimb.mockReturnValue(new Promise<void>(resolve => { resolveInvalidation = resolve }))

    const { result } = setup()
    let settled = false
    const updatePromise = result.current
      .updateClimbCmd({ parentId: 'parent-1', changes: [{ id: '1' }] } as any)
      .then(() => { settled = true })

    await new Promise(resolve => setTimeout(resolve, 0))

    expect(mockedInvalidateClimb).toHaveBeenCalledWith('climb-1')
    expect(settled).toBe(false)
    expect(onUpdateCompleted).not.toHaveBeenCalled()

    resolveInvalidation()
    await updatePromise

    expect(settled).toBe(true)
    expect(onUpdateCompleted).toHaveBeenCalled()
  })

  it('reports GraphQL errors from updating climbs', async () => {
    updateClimbsApi.mockResolvedValue({ errors: [{ message: 'update failed' }] })
    const { result } = setup()

    await result.current.updateClimbCmd({ parentId: 'parent-1', changes: [{ id: '1' }] } as any)

    expect(mockedToast.error).toHaveBeenCalledWith('Climb update error: update failed')
    expect(onUpdateError).toHaveBeenCalled()
    expect(mockedInvalidateArea).not.toHaveBeenCalled()
  })

  it('reports thrown errors from updating climbs', async () => {
    updateClimbsApi.mockRejectedValue(new Error('network down'))
    const { result } = setup()

    await result.current.updateClimbCmd({ parentId: 'parent-1', changes: [{ id: '1' }] } as any)

    expect(mockedToast.error).toHaveBeenCalledWith('Climb update error: network down')
    expect(onUpdateError).toHaveBeenCalled()
  })

  it('deletes climbs, invalidates the parent cache and returns the deleted count', async () => {
    const data = { deleteClimbsApi: 2 }
    deleteClimbsApi.mockResolvedValue({ data })
    const { result } = setup()

    const count = await result.current.deleteClimbsCmd(['climb-1', 'climb-2'])

    expect(count).toBe(2)
    expect(deleteClimbsApi).toHaveBeenCalledWith({
      variables: {
        input: { parentId: 'parent-1', idList: ['climb-1', 'climb-2'] }
      },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(mockedInvalidateArea).toHaveBeenCalledWith('parent-1')
    expect(mockedToast).toHaveBeenCalledWith('Climbs deleted ✔️')
    expect(onDeleteCompleted).toHaveBeenCalledWith(data)
    expect(onDeleteError).not.toHaveBeenCalled()
  })

  it('waits for cache invalidation before resolving climb deletion', async () => {
    deleteClimbsApi.mockResolvedValue({ data: { deleteClimbsApi: 1 } })
    let resolveInvalidation!: () => void
    mockedInvalidateArea.mockReturnValue(new Promise<void>(resolve => { resolveInvalidation = resolve }))

    const { result } = setup()
    let settled = false
    const deletePromise = result.current
      .deleteClimbsCmd(['climb-1'])
      .then(() => { settled = true })

    await new Promise(resolve => setTimeout(resolve, 0))

    expect(mockedInvalidateArea).toHaveBeenCalledWith('parent-1')
    expect(settled).toBe(false)
    expect(onDeleteCompleted).not.toHaveBeenCalled()

    resolveInvalidation()
    await deletePromise

    expect(settled).toBe(true)
    expect(onDeleteCompleted).toHaveBeenCalled()
  })

  it('surfaces GraphQL errors when deleting climbs', async () => {
    deleteClimbsApi.mockResolvedValue({ errors: [{ message: 'delete failed' }] })
    const { result } = setup()

    await expect(result.current.deleteClimbsCmd(['climb-1']))
      .rejects.toThrow('Error running deleteClimbsApi()')
    expect(mockedToast.error).toHaveBeenCalledWith('Climb delete error: delete failed')
    expect(onDeleteError).toHaveBeenCalled()
  })

  it('surfaces null data when deleting climbs', async () => {
    deleteClimbsApi.mockResolvedValue({ data: null })
    const { result } = setup()

    await expect(result.current.deleteClimbsCmd(['climb-1']))
      .rejects.toThrow('Error running deleteClimbsApi()')
    expect(onDeleteError).not.toHaveBeenCalled()
  })

  it('surfaces unexpected delete errors', async () => {
    deleteClimbsApi.mockRejectedValue(new Error('network down'))
    const { result } = setup()

    await expect(result.current.deleteClimbsCmd(['climb-1']))
      .rejects.toThrow('Error running deleteClimbsApi()')
    expect(mockedToast.error).toHaveBeenCalledWith('Climb delete error: network down')
    expect(onDeleteError).toHaveBeenCalled()
  })
})
