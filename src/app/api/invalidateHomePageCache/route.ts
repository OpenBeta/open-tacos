import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

/**
 * Endpoint: /api/invalidateHomePageCache
 */
export async function GET (request: NextRequest): Promise<any> {
  revalidateTag('home-feed', 'max')
  return NextResponse.json({ message: 'OK' }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}
