import { renderHook } from '@testing-library/react'
import { intlWrapper } from '@/tests/renderWithIntl'
import { useMutation, useQuery } from '@apollo/client'
import { toast } from 'react-toastify'
import { invalidateAreaPageCache } from '../../utils'
import useUpdateAreasCmd, { refreshPage } from '../useUpdateAreasCmd'

jest.mock('@apollo/client', () => ({
  useMutation: jest.fn(),
  useQuery: jest.fn()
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
  MUTATION_UPDATE_AREA: 'MUTATION_UPDATE_AREA',
  MUTATION_ADD_AREA: 'MUTATION_ADD_AREA',
  MUTATION_REMOVE_AREA: 'MUTATION_REMOVE_AREA',
  MUTATION_UPDATE_AREAS_SORTING_ORDER: 'MUTATION_UPDATE_AREAS_SORTING_ORDER'
}))

jest.mock('../../graphql/gql/areaById', () => ({
  QUERY_AREA_FOR_EDIT: 'QUERY_AREA_FOR_EDIT'
}))

jest.mock('../../utils', () => ({
  invalidateAreaPageCache: jest.fn().mockResolvedValue(undefined)
}))

const mockedUseMutation = useMutation as jest.Mock
const mockedUseQuery = useQuery as jest.Mock
const mockedToast = toast as unknown as jest.Mock & { error: jest.Mock, info: jest.Mock }
const mockedInvalidateArea = invalidateAreaPageCache as jest.Mock

describe('useUpdateAreasCmd', () => {
  let updateAreaApi: jest.Mock
  let sortingApi: jest.Mock
  let addAreaApi: jest.Mock
  let deleteAreaApi: jest.Mock
  let onUpdateCompleted: jest.Mock
  let onUpdateError: jest.Mock
  let onAddCompleted: jest.Mock
  let onAddError: jest.Mock
  let onDeleteCompleted: jest.Mock
  let onDeleteError: jest.Mock

  beforeEach(() => {
    updateAreaApi = jest.fn()
    sortingApi = jest.fn()
    addAreaApi = jest.fn()
    deleteAreaApi = jest.fn()
    onUpdateCompleted = jest.fn()
    onUpdateError = jest.fn()
    onAddCompleted = jest.fn()
    onAddError = jest.fn()
    onDeleteCompleted = jest.fn()
    onDeleteError = jest.fn()
    mockedToast.mockReset()
    mockedToast.error.mockReset()
    mockedToast.info.mockReset()
    mockedInvalidateArea.mockReset().mockResolvedValue(undefined)
    mockedUseQuery.mockReset().mockReturnValue({ data: { area: { uuid: 'area-1' } }, loading: false })
    mockedUseMutation.mockReset()
    mockedUseMutation
      .mockReturnValueOnce([updateAreaApi])
      .mockReturnValueOnce([sortingApi])
      .mockReturnValueOnce([addAreaApi])
      .mockReturnValueOnce([deleteAreaApi])
  })

  function setup (locale: 'en' | 'es' = 'en'): ReturnType<typeof renderHook<ReturnType<typeof useUpdateAreasCmd>, unknown>> {
    return renderHook(() => useUpdateAreasCmd({
      areaId: 'area-1',
      accessToken: 'access-token',
      onUpdateCompleted,
      onUpdateError,
      onAddCompleted,
      onAddError,
      onDeleteCompleted,
      onDeleteError
    }), { wrapper: intlWrapper(locale) })
  }

  it('shows Spanish toasts for a successful edit and a failed request', async () => {
    updateAreaApi.mockResolvedValueOnce({ data: { updateArea: { uuid: 'area-1' } } }).mockRejectedValueOnce(new Error('offline'))
    const { result } = setup('es')
    await result.current.updateOneAreaCmd({ name: 'Test Area' } as any)
    expect(mockedToast.info).toHaveBeenCalledWith('Zona actualizada ✔️')
    await result.current.updateOneAreaCmd({ name: 'Test Area' } as any)
    expect(mockedToast.error).toHaveBeenCalledWith('Error inesperado: offline')
  })

  it('reads the area for editing via useQuery', () => {
    const { result } = setup()

    const queryResult = result.current.getAreaByIdCmd({ skip: true })

    expect(queryResult).toEqual({ data: { area: { uuid: 'area-1' } }, loading: false })
    expect(mockedUseQuery).toHaveBeenCalledWith('QUERY_AREA_FOR_EDIT', {
      client: {},
      variables: { uuid: 'area-1' },
      fetchPolicy: 'no-cache',
      ssr: false,
      skip: true
    })
  })

  it('updates an area, invalidates cache and calls completion callbacks', async () => {
    const data = { updateArea: { uuid: 'area-1' } }
    updateAreaApi.mockResolvedValue({ data })
    const { result } = setup()

    await result.current.updateOneAreaCmd({ name: 'Updated Area' } as any)

    expect(updateAreaApi).toHaveBeenCalledWith({
      variables: { name: 'Updated Area', uuid: 'area-1' },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(mockedToast.info).toHaveBeenCalledWith('Area updated successfully ✔️')
    expect(mockedInvalidateArea).toHaveBeenCalledWith('area-1')
    expect(onUpdateCompleted).toHaveBeenCalledWith(data)
  })

  it('waits for cache invalidation before resolving the update', async () => {
    updateAreaApi.mockResolvedValue({ data: { updateArea: { uuid: 'area-1' } } })
    let resolveInvalidation!: () => void
    mockedInvalidateArea.mockReturnValue(new Promise<void>(resolve => { resolveInvalidation = resolve }))

    const { result } = setup()
    let settled = false
    const updatePromise = result.current
      .updateOneAreaCmd({ name: 'Updated Area' } as any)
      .then(() => { settled = true })

    await new Promise(resolve => setTimeout(resolve, 0))

    expect(mockedInvalidateArea).toHaveBeenCalledWith('area-1')
    expect(settled).toBe(false)
    expect(onUpdateCompleted).not.toHaveBeenCalled()

    resolveInvalidation()
    await updatePromise

    expect(settled).toBe(true)
    expect(onUpdateCompleted).toHaveBeenCalled()
  })

  it('handles update area errors and exceptions', async () => {
    updateAreaApi.mockResolvedValue({ errors: [{ message: 'bad area' }] })
    const { result } = setup()

    await result.current.updateOneAreaCmd({ name: 'Updated Area' } as any)
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: bad area')
    expect(onUpdateError).toHaveBeenCalled()

    updateAreaApi.mockRejectedValue(new Error('network down'))
    await result.current.updateOneAreaCmd({ name: 'Updated Area' } as any)
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: network down')
    expect(onUpdateError).toHaveBeenCalledTimes(2)
  })

  it('updates area sorting order and ignores empty input', async () => {
    const { result } = setup()

    await result.current.updateAreasSortingOrderCmd([])
    expect(mockedToast.info).toHaveBeenCalledWith('Nothing to update')
    expect(sortingApi).not.toHaveBeenCalled()

    const input = [{ uuid: 'a', leftRightIndex: 0 }] as any
    sortingApi.mockResolvedValue({ data: { updateAreaSortingOrder: true } })
    await result.current.updateAreasSortingOrderCmd(input)
    expect(sortingApi).toHaveBeenCalledWith({
      variables: { input },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(mockedInvalidateArea).toHaveBeenCalledWith('area-1')
    expect(mockedToast.info).toHaveBeenCalledWith('Areas sorting order updated successfully.')
  })

  it('reports sorting order errors and exceptions', async () => {
    sortingApi.mockResolvedValue({ errors: [{ message: 'sorting failed' }] })
    const { result } = setup()
    const input = [{ uuid: 'a', leftRightIndex: 0 }] as any

    await result.current.updateAreasSortingOrderCmd(input)
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: sorting failed')

    sortingApi.mockRejectedValue(new Error('network down'))
    await result.current.updateAreasSortingOrderCmd(input)
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: network down')
  })

  it('adds an area, invalidates parent and new area cache and calls callbacks', async () => {
    addAreaApi.mockResolvedValue({ data: { addArea: { uuid: 'new-area' } } })
    const { result } = setup()

    await result.current.addOneAreaCmd({
      name: 'New Area',
      parentUuid: 'area-1',
      isBoulder: true,
      isLeaf: false
    })

    expect(addAreaApi).toHaveBeenCalledWith({
      variables: {
        name: 'New Area',
        parentUuid: 'area-1',
        isBoulder: true,
        isLeaf: false
      },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(onAddCompleted).toHaveBeenCalledWith({ uuid: 'new-area' })
    expect(mockedToast.info).toHaveBeenCalledWith('Area added 🔥')
    expect(mockedInvalidateArea).toHaveBeenNthCalledWith(1, 'area-1')
    expect(mockedInvalidateArea).toHaveBeenNthCalledWith(2, 'new-area')
  })

  it('waits for parent and new area invalidations before resolving area creation', async () => {
    addAreaApi.mockResolvedValue({ data: { addArea: { uuid: 'new-area' } } })
    const resolvers: Array<() => void> = []
    mockedInvalidateArea.mockImplementation(async () => await new Promise<void>(resolve => {
      resolvers.push(resolve)
    }))

    const { result } = setup()
    let settled = false
    const addPromise = result.current
      .addOneAreaCmd({ name: 'New Area', parentUuid: 'area-1' })
      .then(() => { settled = true })

    await new Promise(resolve => setTimeout(resolve, 0))

    expect(mockedInvalidateArea).toHaveBeenCalledTimes(2)
    expect(settled).toBe(false)
    expect(onAddCompleted).not.toHaveBeenCalled()

    resolvers.forEach(resolve => resolve())
    await addPromise

    expect(settled).toBe(true)
    expect(onAddCompleted).toHaveBeenCalledWith({ uuid: 'new-area' })
  })

  it('omits optional add area fields and reports add errors', async () => {
    addAreaApi.mockResolvedValue({ errors: [{ message: 'add failed' }] })
    const { result } = setup()

    await result.current.addOneAreaCmd({ name: 'New Area', parentUuid: 'area-1' })
    expect(addAreaApi).toHaveBeenCalledWith({
      variables: { name: 'New Area', parentUuid: 'area-1' },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: add failed')
    expect(onAddError).toHaveBeenCalled()

    addAreaApi.mockRejectedValue(new Error('network down'))
    await result.current.addOneAreaCmd({ name: 'New Area', parentUuid: 'area-1' })
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: network down')
    expect(onAddError).toHaveBeenCalledTimes(2)
  })

  it('deletes an area and reports errors', async () => {
    deleteAreaApi.mockResolvedValue({ data: { deleteOneArea: { uuid: 'area-1' } } })
    const { result } = setup()

    await result.current.deleteOneAreaCmd({ uuid: 'area-1' })
    expect(deleteAreaApi).toHaveBeenCalledWith({
      variables: { uuid: 'area-1' },
      context: { headers: { authorization: 'Bearer access-token' } }
    })
    expect(mockedInvalidateArea).toHaveBeenCalledWith('area-1')
    expect(onDeleteCompleted).toHaveBeenCalledWith({ deleteOneArea: { uuid: 'area-1' } })

    deleteAreaApi.mockResolvedValue({ errors: [{ message: 'delete failed' }] })
    await result.current.deleteOneAreaCmd({ uuid: 'area-1' })
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: delete failed')
    expect(onDeleteError).toHaveBeenCalledTimes(1)

    deleteAreaApi.mockRejectedValue(new Error('network down'))
    await result.current.deleteOneAreaCmd({ uuid: 'area-1' })
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: network down')
    expect(onDeleteError).toHaveBeenCalledTimes(2)
  })

  it('refreshPage fetches the url and swallows fetch errors', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true })
    global.fetch = fetchMock as unknown as typeof fetch

    await refreshPage('/some-url')
    expect(fetchMock).toHaveBeenCalledWith('/some-url')

    global.fetch = jest.fn().mockRejectedValue(new Error('network down')) as unknown as typeof fetch
    await expect(refreshPage('/some-url')).resolves.toBeUndefined()
  })
})
