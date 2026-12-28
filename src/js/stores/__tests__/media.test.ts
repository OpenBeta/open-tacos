import { revalidateUserHomePage } from '../media'

describe('revalidateUserHomePage', () => {
  const originalFetch = global.fetch

  afterAll(() => {
    global.fetch = originalFetch
  })

  it('does nothing when uid is null', async () => {
    const fetchMock = jest.fn()
    global.fetch = fetchMock as unknown as typeof fetch

    await revalidateUserHomePage(null)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('calls the revalidate endpoint for a uid', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true })
    global.fetch = fetchMock as unknown as typeof fetch

    await revalidateUserHomePage('user-123')

    expect(fetchMock).toHaveBeenCalledWith('/api/revalidate?&u=user-123')
  })

  it('swallows fetch failures', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network down')) as unknown as typeof fetch

    await expect(revalidateUserHomePage('user-123')).resolves.toBeUndefined()
  })
})
