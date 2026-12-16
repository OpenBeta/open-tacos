/**
 * @jest-environment node
 */
import * as Auth0 from 'auth0'
import { auth0Client, isNullOrEmpty } from '../mobile'

jest.mock('../../../Config', () => ({
  AUTH_CONFIG_SERVER: {
    clientId: 'web-client-id',
    clientSecret: 'web-client-secret',
    issuer: 'https://auth.example.com',
    mgmtClientId: 'mgmt',
    mgmtClientSecret: 'mgmt-secret',
    mgmtClientAudience: 'https://auth.example.com/api/v2/',
    nextauthSecret: 'test-secret'
  }
}))

jest.mock('auth0', () => ({
  AuthenticationClient: jest.fn().mockImplementation(() => ({ mocked: true }))
}))

const mockedAuthenticationClient = Auth0.AuthenticationClient as jest.Mock

describe('mobile auth client helpers', () => {
  it('constructs the Auth0 authentication client from server config', () => {
    expect(auth0Client).toEqual({ mocked: true })
    expect(mockedAuthenticationClient).toHaveBeenCalledWith({
      domain: 'auth.example.com',
      clientId: 'web-client-id',
      clientSecret: 'web-client-secret'
    })
  })

  const cases: Array<[string, string | null | undefined, boolean]> = [
    ['null', null, true],
    ['undefined', undefined, true],
    ['empty string', '', true],
    ['whitespace only', '   ', true],
    ['non-empty string', 'climber', false],
    ['padded string', ' climber ', false]
  ]

  it.each(cases)('isNullOrEmpty handles %s', (_label, input, expected) => {
    expect(isNullOrEmpty(input)).toBe(expected)
  })
})
