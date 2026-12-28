import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import React, { type JSX } from 'react'
import {
  gql,
  useQuery
} from '@apollo/client'
import { graphqlClient } from '../../js/graphql/Client'

const GET_CRAGS_NEAR = gql`query CragsNear($placeId: String, $lng: Float, $lat: Float, $maxDistance: Int) {
    cragsNear(placeId: $placeId, lnglat: {lat: $lat, lng: $lng}, maxDistance: $maxDistance) {
        count
        _id
        placeId
    }
  }`

const CragsNearBy = ({ center, placeId }: { center: [number, number], placeId: string }): JSX.Element | null => {
  const t = useTranslations()
  const { loading, data } = useQuery(GET_CRAGS_NEAR, {
    client: graphqlClient,
    variables: {
      placeId,
      lng: center[0],
      lat: center[1],
      maxDistance: 160000
    }
  })
  if (data === undefined || data.cragsNear.length === 0) {
    return null
  }

  if (loading) {
    return (
      <div>{loading && t('Common.loading')}</div>
    )
  }
  return (
    <CragDensity crags={data.cragsNear} />
  )
}

export default CragsNearBy

export const CragDensity = ({ crags }: { crags: any[] }): JSX.Element => {
  const t = useTranslations()
  const LABELS = densityLabels(t)
  return (
    <div className='mt-4 w-full'>
      <div className='flex items-end space-x-2 w-full'>
        {crags.map(
          ({ _id, count }: { _id: string, count: number }) => {
            return (
              <div key={_id} className='flex-1'>
                <div className='text-xl text-center'>{count}</div>
                <div className='text-center text-xs text-secondary'>
                  {LABELS[_id].label}
                </div>
              </div>
            )
          })}
      </div>
    </div>
  )
}

export const densityLabels = (t: Translator): Record<string, { label: string, width: number }> => ({
  0: {
    label: t('Filters.nearby'),
    width: 4
  },
  48: {
    label: t('Filters.short'),
    width: 8
  },
  96: {
    label: t('Filters.medium'),
    width: 16
  },
  160: {
    label: t('Filters.long'),
    width: 16
  },
  theRest: {
    label: t('Filters.distant'),
    width: 20
  }
})
