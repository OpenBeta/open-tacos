import handler from 'vinext/server/fetch-handler'

// Read-only POC worker wrapper.
// NextAuth v4 is not compatible with vinext/Workers, so stub the auth endpoints
// that the client SessionProvider calls. Everything else delegates to vinext.
const NO_INDEX = { 'x-robots-tag': 'noindex, nofollow' }

export default {
  async fetch (request: Request, env: unknown, ctx: unknown): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/api/auth/session' && request.method === 'GET') {
      // NextAuth's client fetchData calls Object.keys(data), so return {} not null.
      return Response.json({}, {
        headers: { 'cache-control': 'no-store', ...NO_INDEX }
      })
    }
    if (url.pathname === '/api/auth/_log') {
      return new Response(null, { status: 204 })
    }
    if (url.pathname === '/api/auth/csrf' || url.pathname === '/api/auth/providers') {
      return Response.json({}, { headers: { 'cache-control': 'no-store', ...NO_INDEX } })
    }

    const response = await handler.fetch(
      request,
      env as Parameters<typeof handler.fetch>[1],
      ctx as Parameters<typeof handler.fetch>[2]
    )
    const headers = new Headers(response.headers)
    headers.set('x-robots-tag', 'noindex, nofollow')
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    })
  }
}
