import { gql } from '@apollo/client'

import { getClient } from './ServerClient'
import {
  buildUSATableOfContent,
  DEFAULT_MAX_AREAS_PER_STATE,
  StateDataProps,
  USAToCProps
} from './usaTableOfContent'

export { buildUSATableOfContent, DEFAULT_MAX_AREAS_PER_STATE }
export type { StateDataProps, USAToCProps }

/**
 * - Get all US states
 * - Get high density areas in the US
 */
const query = gql`
  query UsaAreas( $filter: Filter) {
    area(uuid: "1db1e8ba-a40e-587c-88a4-64f5ea814b8e") {
      totalClimbs
      uuid
      children {
        areaName
        uuid
        totalClimbs
      }
    }
    areas(filter: $filter, sort: { totalClimbs: -1 }) {
      id
      uuid
      areaName
      pathTokens
      ancestors
      totalClimbs
      density
      aggregate {
        byDiscipline {
            sport {
              total
            }
            trad {
              total
            }
            boulder {
              total
            }
            tr {
              total
            }
            alpine {
              total
            }
            mixed {
              total
            }
            aid {
              total
            }
          }
      }
      metadata {
        lat
        lng
        areaId
      }
    }
  }`

export const getPopularAreasInUSA = async (): Promise<USAToCProps> => {
  const rs = await getClient().query<USAToCProps>({
    query,
    variables: {
      filter: {
        field_compare: [{
          field: 'totalClimbs',
          num: 200,
          comparison: 'gt'
        }, {
          field: 'density',
          num: 0.8,
          comparison: 'gt'
        }]
      }
    }
  })
  return rs.data
}

export const getUSATableOfContent = async (
  maxAreasPerState?: number
): Promise<Map<string, StateDataProps>> => {
  const highDensityList = await getPopularAreasInUSA()
  return buildUSATableOfContent(highDensityList, maxAreasPerState)
}
