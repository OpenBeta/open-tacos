/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { deleteMediaFromBucket } from '../../../../../js/media/storageClient'
import { POST } from '../route'

jest.mock('nanoid', () => ({
  customAlphabet: jest.fn(() => () => 'abcd123456')
}))

jest.mock('nanoid-dictionary', () => ({
  nolookalikesSafe: 'abcdefghijklmnopqrstuvwxyz'
}))

jest.mock('../../../../../js/auth/withUserAuth', () => ({
  withUserAuth: (handler: unknown) => handler,
  PREDEFINED_HEADERS: {
    user_uuid: 'x-openbeta-user-uuid',
    auth0_id: 'x-auth0-userid',
    access_token: 'x-auth0-access-token'
  }
}))

jest.mock('../../../../../js/media/storageClient', () => ({
  deleteMediaFromBucket: jest.fn()
}))

const mockedDeleteMediaFromBucket = deleteMediaFromBucket as jest.Mock

function buildRequest (filename?: string, uuid?: string): NextRequest {
  const query = filename == null ? '' : `?filename=${encodeURIComponent(filename)}`
  const headers: Record<string, string> = {}
  if (uuid != null) headers['x-openbeta-user-uuid'] = uuid
  return new NextRequest(`http://localhost:3000/api/user/remove-media${query}`, {
    method: 'POST',
    headers
  })
}

describe('POST /api/user/remove-media', () => {
  let consoleLogSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
  })

  it('returns 400 when filename or uuid is missing', async () => {
    const missingFilename = await POST(buildRequest(undefined, 'user-123'))
    expect(missingFilename.status).toBe(400)
    expect(await missingFilename.json()).toEqual({
      error: 'Bad Request - Missing filename parameter'
    })

    const missingUuid = await POST(buildRequest('photo.jpg'))
    expect(missingUuid.status).toBe(400)
    expect(mockedDeleteMediaFromBucket).not.toHaveBeenCalled()
  })

  it('deletes the user-scoped media object', async () => {
    mockedDeleteMediaFromBucket.mockResolvedValue(undefined)

    const res = await POST(buildRequest('photo.jpg', 'user-123'))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'Media file deleted successfully' })
    expect(mockedDeleteMediaFromBucket).toHaveBeenCalledWith('u/user-123/photo.jpg')
  })

  it('sanitizes traversal paths before deleting from the bucket', async () => {
    mockedDeleteMediaFromBucket.mockResolvedValue(undefined)

    const res = await POST(buildRequest('../../secret.jpg', 'user-123'))

    expect(res.status).toBe(200)
    expect(mockedDeleteMediaFromBucket).toHaveBeenCalledWith('u/user-123/secret.jpg')
  })

  it('returns 500 when bucket deletion fails', async () => {
    mockedDeleteMediaFromBucket.mockRejectedValue(new Error('GCS failure'))

    const res = await POST(buildRequest('photo.jpg', 'user-123'))

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({
      error: 'Internal Server Error - Failed to delete media file'
    })
  })
})
