/**
 * @jest-environment node
 */
import { NextRequest, NextResponse } from 'next/server'

describe('withMobileAuth', () => {
  const ORIGINAL_SECRET = process.env.MOBILE_AUTH_SECRET
  let withMobileAuth: typeof import('../withMobileAuth').withMobileAuth

  beforeAll(async () => {
    process.env.MOBILE_AUTH_SECRET = 'test-mobile-secret'
    jest.resetModules()
    ;({ withMobileAuth } = await import('../withMobileAuth'))
  })

  afterAll(() => {
    if (ORIGINAL_SECRET == null) delete process.env.MOBILE_AUTH_SECRET
    else process.env.MOBILE_AUTH_SECRET = ORIGINAL_SECRET
  })

  it('rejects non-POST requests with 405', async () => {
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }))
    const wrapped = withMobileAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/mobile/login', { method: 'GET' })

    const res = await wrapped(req)

    expect(res.status).toBe(405)
    expect(await res.json()).toEqual({ message: 'Must send POST request' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('rejects POST requests with a missing Secret header', async () => {
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }))
    const wrapped = withMobileAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/mobile/login', { method: 'POST' })

    const res = await wrapped(req)

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ message: 'Unauthorized' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('rejects POST requests with the wrong Secret header', async () => {
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }))
    const wrapped = withMobileAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/mobile/login', {
      method: 'POST',
      headers: { Secret: 'wrong-secret' }
    })

    const res = await wrapped(req)

    expect(res.status).toBe(401)
    expect(handler).not.toHaveBeenCalled()
  })

  it('calls the wrapped handler for POST requests with the valid Secret header', async () => {
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }, { status: 200 }))
    const wrapped = withMobileAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/mobile/login', {
      method: 'POST',
      headers: { Secret: 'test-mobile-secret' }
    })

    const res = await wrapped(req)

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(req)
  })
})
