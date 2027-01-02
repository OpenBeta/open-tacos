import { gql } from '@apollo/client'

import { AreaType, AreaUpdatableFieldsType, ClimbDisciplineRecord } from '../../types'

/**
 * Queries and Mutations for edits
 */

export const MUTATION_ADD_COUNTRY = gql`
mutation ($isoCode: String!) {
    addCountry(input: {alpha3ISOCode: $isoCode}) {
      areaName
      uuid
    }
}`

export const MUTATION_ADD_AREA = gql`
mutation ($name: String!, $parentUuid: ID, $countryCode: String, $isBoulder: Boolean, $isLeaf: Boolean) {
    addArea(input: { name: $name, parentUuid: $parentUuid, countryCode: $countryCode, isBoulder: $isBoulder, isLeaf: $isLeaf } ) {
      areaName
      uuid
    }
}`

export const MUTATION_REMOVE_AREA = gql`
mutation ($uuid: String!) {
    removeArea(input: { uuid: $uuid } ) {
      areaName
      uuid
    }
}`

export const MUTATION_UPDATE_AREAS_SORTING_ORDER = gql`
mutation ($input: [AreaSortingInput]) {
    updateAreasSortingOrder(input: $input)
}
`

export interface AreaSortingInput {
  areaId: string
  leftRightIndex: number
}

export interface DeleteOneAreaInputType {
  uuid: string
}

export type DeleteOneAreaReturnType = Pick<AreaType, 'uuid' | 'areaName'>

export const MUTATION_UPDATE_AREA = gql`
mutation ($uuid: String!, $areaName: String, $isDestination: Boolean, $isLeaf: Boolean, $isBoulder: Boolean, $shortCode: String, $lat: Float, $lng: Float, $description: String, $areaLocation: String) {
    updateArea(input: {
      uuid: $uuid,
      areaName: $areaName,
      isDestination: $isDestination,
      isLeaf: $isLeaf,
      isBoulder: $isBoulder,
      shortCode: $shortCode,
      lat: $lat,
      lng: $lng,
      description: $description,
      areaLocation: $areaLocation
    }) {
      areaName
      uuid
    }
}`

export const MUTATION_UPDATE_CLIMBS = gql`
mutation ($input: UpdateClimbsInput) {
  updateClimbs(input: $input) {
    id
  }
}
`
export const MUTATION_DELETE_CLIMBS = gql`
mutation ($input: DeleteManyClimbsInput) {
  deleteClimbs(input: $input)
}
`

export interface PitchInput {
  id?: string
  parentId?: string
  pitchNumber: number
  grades?: Record<string, string | null>
  disciplines?: Partial<ClimbDisciplineRecord>
  length?: number | null
  boltsCount?: number | null
  description?: string | null
}

export interface IndividualClimbChangeInput {
  pitches?: PitchInput[]
  id?: string // Null or undefined id will create a new climb
  name?: string
  description?: string
  grade?: string
  leftRightIndex?: number
  disciplines?: Partial<ClimbDisciplineRecord>
  length?: number
  fa?: string
}

export interface UpdateClimbsInput {
  parentId: string
  changes: IndividualClimbChangeInput[]
}

/**
 * A reusable fragment
 */
export const FRAGMENT_CHANGE_HISTORY = gql`
  fragment ChangeHistoryFields on History {
    id
    createdAt
    operation
    editedByUser
    changes {
      dbOp
      changeId
      updateDescription {
        updatedFields
      }
      fullDocument {
        __typename
        ... on Area {
          areaName
          uuid
          areaContent: content {
            description
            areaLocation
          }
          metadata {
            areaId
            isDestination
            leaf
            isBoulder
            lat
            lng
            leftRightIndex
          }
          shortCode
        }
        ... on Climb {
          id
          name
          uuid
          content {
            description
          }
          grades {
            ai
            aid
            brazilian_crux: brazilianCrux
            ewbank
            font
            french
            norwegian
            saxon
            vscale
            yds
            uiaa
            wi
          }
          type {
            aid
            alpine
            bouldering
            deepwatersolo
            ice
            mixed
            snow
            sport
            tr
            trad
          }
          boltsCount
          fa
          length
        }
        ... on Organization {
          orgId
          displayName
        }
      }
    }
  }`

export const FRAGMENT_AUTHOR_METADATA = gql`
  fragment AuthorMetadataFields on AuthorMetadata {
       createdAt
       updatedAt
       createdByUser
       updatedByUser
}`

export const QUERY_RECENT_CHANGE_HISTORY = gql`
  ${FRAGMENT_CHANGE_HISTORY}
  query ($filter: AllHistoryFilter) {
    getChangeHistory(filter: $filter) {
      ...ChangeHistoryFields
    }
  }
`

export interface AddAreaProps {
  name: string
  parentUuid?: string
  countryCode?: string
  isBoulder?: boolean
  isLeaf?: boolean
}

export type AddAreaReturnType = Pick<AreaType, 'areaName' | 'uuid'>

export interface RemoveAreaProps {
  uuid: string
}

export type RemoveAreaReturnType = Pick<AreaType, 'areaName' | 'uuid'>

export interface UpdateAreaProps extends AreaUpdatableFieldsType {
  uuid: string
}

export type UpdateOneAreaInputType = Partial<Required<Pick<AreaUpdatableFieldsType, 'areaName' | 'description' | 'areaLocation' | 'lat' | 'lng' | 'isLeaf' | 'isBoulder'>> & { uuid: string }>

export type UpdateAreaApiReturnType = Pick<AreaType, 'areaName' | 'uuid'>

export interface DeleteManyClimbsInputType {
  parentId: string
  idList: string[]
}

export type DeleteManyClimbsAPI = (input: DeleteManyClimbsInputType) => Promise<number>
