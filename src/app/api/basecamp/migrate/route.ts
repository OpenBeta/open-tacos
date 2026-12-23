import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'

import { withUserAuth } from '@/js/auth/withUserAuth'
import { migratePasswordlessUser } from '@/js/auth/ManagementClient'
import { UserRole } from '@/js/types'
import { authOptions } from '@/app/api/auth/[...nextauth]/authOptions'

/**
 * Migrate an Auth0 passwordless account to an email/password account.
 * Admin-only; used by the Basecamp user management dashboard.
 */
const handler = async (req: NextRequest): Promise<NextResponse> => {
  try {
    const session = await getServerSession({ req, ...authOptions })
    if (!(session?.user.metadata?.roles?.includes(UserRole.USER_ADMIN) ?? false)) {
      return NextResponse.json(
        { message: 'Migration failed: user not authorized', errorCode: 3 },
        { status: 401 }
      )
    }

    const userId = req.nextUrl.searchParams.get('id')
    if (userId == null) {
      return NextResponse.json(
        { message: 'Missing user id', errorCode: 2 },
        { status: 400 }
      )
    }

    await migratePasswordlessUser(userId)
    return NextResponse.json({ message: 'OK' })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error'
    console.error('/api/basecamp/migrate', e)
    return NextResponse.json(
      { message: `Unexpected error: ${message}`, errorCode: 2 },
      { status: 503 }
    )
  }
}

export const GET = withUserAuth(handler)
