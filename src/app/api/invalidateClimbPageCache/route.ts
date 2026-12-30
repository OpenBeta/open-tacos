import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { validate } from 'uuid'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

/**
 * Endpoint: /api/invalidateClimbPageCache
 */
export async function GET (request: NextRequest): Promise<any> {
  const uuid = request.nextUrl.searchParams.get('uuid') as string
  if (uuid == null || !validate(uuid)) {
    return NextResponse.json({ message: 'Missing uuid in query string' }, { headers: { 'Cache-Control': 'no-store' } })
  } else {
    revalidateTag(`climbId=${uuid}`, 'max')
    return NextResponse.json({ message: 'OK' }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  }
}
