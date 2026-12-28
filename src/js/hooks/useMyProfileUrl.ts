import useSWR from 'swr'
import { useSession } from 'next-auth/react'
import { graphqlClient } from '../graphql/Client'
import { QUERY_GET_USERNAME_BY_UUID } from '../graphql/gql/users'
import { Username } from '../types'

const getUsername = async ([, userUuid]: readonly ['username', string]): Promise<string | null> => {
  const res = await graphqlClient.query<{ getUsername?: Username }, { userUuid: string }>({
    query: QUERY_GET_USERNAME_BY_UUID,
    variables: { userUuid },
    fetchPolicy: 'no-cache'
  })
  return res.data?.getUsername?.username ?? null
}

/**
 * Public profile URL of the signed-in user.
 *
 * Username changes don't update the session, so the current username is looked up by uuid.
 * Until the lookup completes, falls back to `/api/user/me`, which redirects server-side.
 */
export default function useMyProfileUrl (): string {
  const { data: session } = useSession()
  const userUuid = session?.user?.metadata?.uuid
  const { data: username } = useSWR(userUuid != null ? ['username', userUuid] as const : null, getUsername)
  return username != null ? `/u/${username}` : '/api/user/me'
}
