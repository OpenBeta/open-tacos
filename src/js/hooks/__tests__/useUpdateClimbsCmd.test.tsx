import { renderHook } from '@testing-library/react'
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
    const data = { updateClimbs: ['climb-1', 'climb-2'] }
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
