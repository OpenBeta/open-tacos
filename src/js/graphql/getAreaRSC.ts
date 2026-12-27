import { FetchPolicy } from '@apollo/client'

import { QUERY_AREA_BY_ID, QUERY_AREA_EDIT, QUERY_AREA_PAGE_BY_ID } from './gql/areaById'
import { getClient } from './ServerClient'
import { AreaType, MediaWithTags } from '../types'

export interface AreaPageDataProps {
  area: AreaType | null
}

export interface AreaPageRSCDataProps extends AreaPageDataProps {
  mediaTotalCount: number
}

type AreaPageQueryArea = Omit<AreaType, 'media'> & {
  mediaPagination?: {
    mediaConnection?: {
      edges?: Array<{ node: MediaWithTags }>
      pageInfo?: {
        totalItems?: number
        hasNextPage?: boolean
      }
    } | null
  } | null
}

interface AreaPageQueryResult {
  area: AreaPageQueryArea | null
}

/**
 * Get area page data React Server Component version.
 * @param uuid area uuid
 */
export const getAreaRSC = async (uuid: string, fetchPolicy: FetchPolicy = 'no-cache'): Promise<AreaPageDataProps> => {
  try {
    const rs = await getClient().query<AreaPageDataProps>({
      query: QUERY_AREA_BY_ID,
      variables: {
        uuid
      },
      context: {
        dynamicTag: `areaId=${uuid}`
      },
      fetchPolicy
    })
    return rs.data
  } catch (error) {
    console.error(error)
    return { area: null }
  }
}

/**
 * Get area data for the edit dashboard without fetching the full media payload.
 * Errors propagate so transient API failures are handled by the error boundary
 * instead of being treated as a missing area (404).
 * @param uuid area uuid
 */
export const getAreaForEdit = async (uuid: string): Promise<AreaPageDataProps> => {
  const rs = await getClient().query<AreaPageDataProps>({
    query: QUERY_AREA_EDIT,
    variables: {
      uuid
    },
    context: {
      dynamicTag: `areaId=${uuid}`
    },
    fetchPolicy: 'no-cache'
  })
  return rs.data
}

/**
 * Get area page data for the area page: only fetch a small preview of media
 * plus the total photo count instead of every photo in the area subtree.
 * @param uuid area uuid
 */
export const getAreaPageRSC = async (uuid: string, fetchPolicy: FetchPolicy = 'no-cache'): Promise<AreaPageRSCDataProps> => {
  try {
    const rs = await getClient().query<AreaPageQueryResult>({
      query: QUERY_AREA_PAGE_BY_ID,
      variables: {
        uuid
      },
      context: {
        dynamicTag: `areaId=${uuid}`
      },
      fetchPolicy
    })

    const rawArea = rs.data?.area ?? null
    if (rawArea == null) {
      return { area: null, mediaTotalCount: 0 }
    }

    const { mediaPagination, ...area } = rawArea
    const mediaConnection = mediaPagination?.mediaConnection
    const media = mediaConnection?.edges?.map(edge => edge.node) ?? []
    const mediaTotalCount = mediaConnection?.pageInfo?.totalItems ?? media.length

    return {
      area: { ...area, media },
      mediaTotalCount
    }
  } catch (error) {
    console.error(error)
    return { area: null, mediaTotalCount: 0 }
  }
}
