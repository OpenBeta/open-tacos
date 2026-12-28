import { AreaType } from '../types'

interface StateSimpleStatsProps {
  /** State name */
  areaName: string
  uuid: string
  totalClimbs: number
}

export interface USAToCProps {
  area: {
    uuid: string
    children: StateSimpleStatsProps[]
  }
  areas: AreaType[]
}

export interface StateDataProps {
  name: string
  uuid: string
  totalClimbs: number
  areas: AreaType[]
}

/** Default maximum number of child areas to display per state in USA table of contents */
export const DEFAULT_MAX_AREAS_PER_STATE = 5

/**
 * Build USA Table of Content map with an optional limit on child areas per state.
 * When `maxAreasPerState` is omitted or `<= 0`, all child areas are kept so the UI
 * can display a show more/less toggle.
 *
 * @param highDensityList - Data containing USA children states and high density areas
 * @param maxAreasPerState - Optional maximum number of child areas to include per state
 */
export const buildUSATableOfContent = (
  highDensityList: USAToCProps,
  maxAreasPerState?: number
): Map<string, StateDataProps> => {
  const stateMap = new Map<string, StateDataProps>()

  for (const state of highDensityList.area.children) {
    const { areaName, totalClimbs, uuid } = state
    if (process.env.NEXT_PUBLIC_TEST_AREA_IDS?.match(uuid) != null) {
      continue
    }
    stateMap.set(state.areaName.toLowerCase(), {
      name: areaName,
      totalClimbs,
      uuid,
      areas: []
    })
  }

  for (const area of highDensityList.areas) {
    const { pathTokens, ancestors } = area
    if (pathTokens.length < 2) continue
    const state = pathTokens[1]
    const stateData = stateMap.get(state.toLowerCase())
    if (stateData != null) {
      stateData.uuid = ancestors[1]
      if (maxAreasPerState == null || maxAreasPerState <= 0 || stateData.areas.length < maxAreasPerState) {
        stateData.areas.push(area)
      }
    }
  }
  return stateMap
}
