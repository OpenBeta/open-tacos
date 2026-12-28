/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { getSignedUrlForUpload } from '../../../../../js/media/storageClient'
import { GET } from '../route'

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
  getSignedUrlForUpload: jest.fn()
}))

const mockedGetSignedUrlForUpload = getSignedUrlForUpload as jest.Mock

function buildRequest (filename?: string): NextRequest {
  const query = filename == null ? '' : `?filename=${encodeURIComponent(filename)}`
  return new NextRequest(`http://localhost:3000/api/user/get-signed-url${query}`, {
    headers: { 'x-openbeta-user-uuid': 'user-123' }
  })
}

describe('GET /api/user/get-signed-url', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('returns 400 when filename is missing', async () => {
    const res = await GET(buildRequest())

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Bad Request - Missing filename parameter' })
    expect(mockedGetSignedUrlForUpload).not.toHaveBeenCalled()
  })

  it('returns a signed URL and user-scoped filename', async () => {
    mockedGetSignedUrlForUpload.mockResolvedValue('https://storage.example/upload-signed')

    const res = await GET(buildRequest('photo.jpg'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.url).toBe('https://storage.example/upload-signed')
    expect(body.fullFilename).toMatch(/^\/u\/user-123\/[A-Za-z0-9]{10}\.jpg$/)
    expect(mockedGetSignedUrlForUpload).toHaveBeenCalledWith(
      expect.stringMatching(/^u\/user-123\/[A-Za-z0-9]{10}\.jpg$/)
    )
  })

  it('returns 500 when generating a signed URL fails', async () => {
    mockedGetSignedUrlForUpload.mockRejectedValue(new Error('GCS unavailable'))

    const res = await GET(buildRequest('photo.jpg'))

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({
      error: 'Internal Server Error - Failed to generate signed URL'
    })
  })
})
