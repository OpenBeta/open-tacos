/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import {
  extractFilenameAndUuidFromAuthenticatedRequest,
  getBucketPathFromRequest,
  prepareFilenameFromRequest
} from '../utils'

jest.mock('nanoid', () => ({
  customAlphabet: jest.fn(() => () => 'abcd123456')
}))

jest.mock('nanoid-dictionary', () => ({
  nolookalikesSafe: 'abcdefghijklmnopqrstuvwxyz'
}))

jest.mock('../../../../../js/auth/withUserAuth', () => ({
  PREDEFINED_HEADERS: {
    user_uuid: 'x-openbeta-user-uuid',
    auth0_id: 'x-auth0-userid',
    access_token: 'x-auth0-access-token'
  }
}))

function buildRequest (filename?: string, uuid?: string): NextRequest {
  const query = filename == null ? '' : `?filename=${encodeURIComponent(filename)}`
  const headers: Record<string, string> = {}
  if (uuid != null) headers['x-openbeta-user-uuid'] = uuid
  return new NextRequest(`http://localhost:3000/api/user/get-signed-url${query}`, { headers })
}

describe('get-signed-url utils', () => {
  it('extracts filename and authenticated user uuid', () => {
    const req = buildRequest('photo.jpg', 'user-123')

    expect(extractFilenameAndUuidFromAuthenticatedRequest(req)).toEqual(['photo.jpg', 'user-123'])
  })

  it('returns null when filename or uuid header is missing', () => {
    expect(extractFilenameAndUuidFromAuthenticatedRequest(buildRequest(undefined, 'user-123'))).toBeNull()
    expect(extractFilenameAndUuidFromAuthenticatedRequest(buildRequest('photo.jpg'))).toBeNull()
  })

  it('builds a safe bucket path scoped to the authenticated user', () => {
    const req = buildRequest('folder/photo.jpg', 'user-123')

    expect(getBucketPathFromRequest(req)).toBe('u/user-123/photo.jpg')
  })

  it('strips directory traversal from filenames when building bucket paths', () => {
    const req = buildRequest('../../secret.jpg', 'user-123')

    expect(getBucketPathFromRequest(req)).toBe('u/user-123/secret.jpg')
  })

  it('returns null when required request data is missing', () => {
    expect(getBucketPathFromRequest(buildRequest(undefined, 'user-123'))).toBeNull()
    expect(getBucketPathFromRequest(buildRequest('photo.jpg'))).toBeNull()
  })

  it('prepares a randomized filename scoped to the authenticated user', () => {
    const filename = prepareFilenameFromRequest(buildRequest('photo.jpg', 'user-123'))

    expect(filename).not.toBeNull()
    expect(filename?.startsWith('u/user-123/')).toBe(true)
    expect(filename?.endsWith('.jpg')).toBe(true)
    expect(filename?.length).toBe('u/user-123/'.length + 10 + '.jpg'.length)
  })

  it('returns null when preparing a filename with missing data', () => {
    expect(prepareFilenameFromRequest(buildRequest('photo.jpg'))).toBeNull()
  })
})
