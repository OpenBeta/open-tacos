import { useTranslations } from 'next-intl'
import { useMutation } from '@apollo/client'
import { GraphQLError } from 'graphql'
import { toast } from 'react-toastify'
import { graphqlClient } from '../graphql/Client'
import { MUTATION_UPDATE_CLIMBS, MUTATION_DELETE_CLIMBS, UpdateClimbsInput, DeleteManyClimbsInputType } from '../graphql/gql/contribs'
import { invalidateAreaPageCache, invalidateClimbPageCache } from '../utils'
import { getFreshAccessToken } from '../auth/getFreshAccessToken'

type UpdateClimbCmdType = (input: UpdateClimbsInput) => Promise<void>
type DeleteClimbsCmdType = (idList: string[]) => Promise<number>

interface UpdateClimbsHookProps {
  parentId: string
  accessToken: string
  onUpdateCompleted?: (data: any) => void
  onUpdateError?: (error: any) => void
  onDeleteCompleted?: (data: any) => void
  onDeleteError?: (error: any) => void
}

interface UpdateClimbsHookReturn {
  updateClimbCmd: UpdateClimbCmdType
  deleteClimbsCmd: DeleteClimbsCmdType
}

/**
 * React hook for update/delete Climb API
 * @param parentId
 * @param accessToken JWT token
 */
export default function useUpdateClimbsCmd ({ parentId, accessToken = '', onUpdateCompleted, onUpdateError, onDeleteCompleted, onDeleteError }: UpdateClimbsHookProps): UpdateClimbsHookReturn {
  const t = useTranslations()
  /**
   * Add/Update Climbs API
   */
  const [updateClimbsApi] = useMutation<{ updateClimbs: Array<{ id?: string } | null> | null }, { input: UpdateClimbsInput }>(
    MUTATION_UPDATE_CLIMBS, {
      client: graphqlClient,
      errorPolicy: 'none'
    }
  )

  const updateClimbCmd: UpdateClimbCmdType = async (input) => {
    if (input.changes.length === 0) {
      toast(t('Feedback.empty'))
      return
    }
    try {
      const token = await getFreshAccessToken(accessToken)
      const res = await updateClimbsApi({
        variables: {
          input
        },
        context: {
          headers: {
            authorization: `Bearer ${token}`
          }
        }
      })

      if (res.errors != null) {
        toast.error(t('Feedback.updateError', { message: res.errors[0]?.message ?? t('Common.unknownError') }))
        if (onUpdateError != null) {
          onUpdateError(res.errors)
        }
        return
      }

      if (res.data != null) {
        // Trigger Next to build newly create climb pages
        const { updateClimbs } = res.data
        const idList = Array.isArray(updateClimbs)
          ? updateClimbs
            .map(climb => climb?.id)
            .filter((id): id is string => typeof id === 'string')
          : []

        // Wait for cache invalidation before resolving so callers can safely refresh
        await Promise.all([
          ...idList.map(async climbId => await invalidateClimbPageCache(climbId)),
          // Rebuild the parent area page
          invalidateAreaPageCache(parentId)
        ])

        toast(t('Feedback.climbsUpdated'))

        if (onUpdateCompleted != null) {
          onUpdateCompleted(res.data)
        }
      }
    } catch (error) {
      toast.error(t('Feedback.updateError', { message: error instanceof Error ? error.message : t('Common.unknownError') }))
      if (onUpdateError != null) {
        onUpdateError(error)
      }
    }
  }

  /**
   * Delete climbs API
   */
  const [deleteClimbsApi] = useMutation<{ deleteClimbsApi: number }, { input: DeleteManyClimbsInputType }>(
    MUTATION_DELETE_CLIMBS, {
      client: graphqlClient,
      errorPolicy: 'none'
    }
  )

  const deleteClimbsCmd: DeleteClimbsCmdType = async (idList) => {
    try {
      const token = await getFreshAccessToken(accessToken)
      const rs = await deleteClimbsApi({
        variables: {
          input: {
            parentId,
            idList
          }
        },
        context: {
          headers: {
            authorization: `Bearer ${token}`
          }
        }
      })

      if (rs.errors != null) {
        toast.error(t('Feedback.deleteError', { message: rs.errors[0]?.message ?? t('Common.unknownError') }))
        if (onDeleteError != null) {
          onDeleteError(rs.errors)
        }
        throw new GraphQLError('Error running deleteClimbsApi()')
      }

      if (rs.data == null) {
        throw new GraphQLError('Error running deleteClimbsApi()')
      }

      await invalidateAreaPageCache(parentId)
      toast(t('Feedback.climbsDeleted'))
      if (onDeleteCompleted != null) {
        onDeleteCompleted(rs.data)
      }

      return rs.data.deleteClimbsApi
    } catch (error) {
      if (error instanceof GraphQLError) {
        throw error
      }
      toast.error(t('Feedback.deleteError', { message: error instanceof Error ? error.message : t('Common.unknownError') }))
      if (onDeleteError != null) {
        onDeleteError(error)
      }
      throw new GraphQLError('Error running deleteClimbsApi()')
    }
  }

  return { updateClimbCmd, deleteClimbsCmd }
}
