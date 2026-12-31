import { gql } from '@apollo/client'

import { FRAGMENT_MEDIA_WITH_TAGS } from './tags'
import { FRAGMENT_AUTHOR_METADATA } from './contribs'

/**
 * A reusable fragment for climb disciplines
 */
export const FRAGMENT_CLIMB_DISCIPLINES = gql`
 fragment ClimbDisciplineFields on GradeType {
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
  }`

export const FRAGMENT_CLIMB_TYPES = gql`
  fragment ClimbTypeFields on ClimbType {
    trad
    sport
    bouldering
    deepwatersolo
    alpine
    snow
    ice
    mixed
    aid
    tr
  }
`

export const QUERY_CLIMB_BY_ID = gql`
  ${FRAGMENT_CLIMB_DISCIPLINES}
  ${FRAGMENT_CLIMB_TYPES}
  ${FRAGMENT_MEDIA_WITH_TAGS}
  ${FRAGMENT_AUTHOR_METADATA}
  query ClimbByUUID($id: ID) {
    climb(uuid: $id) {
      id
      uuid
      name
      fa
      length
      yds
      grades {
        ...ClimbDisciplineFields
      }
      safety
      type {
        ...ClimbTypeFields
      }
      pitches {
        id
        parentId
        pitchNumber
        grades {
          ...ClimbDisciplineFields
        }
        type {
          ...ClimbTypeFields
        }
        length
        boltsCount
        description
      }
      media {
        ... MediaWithTagsFields
      }
      content {
        description
      }
      pathTokens
      ancestors
      metadata {
        climbId
      }
      parent {
        uuid,
        areaName
        gradeContext
        metadata {
          isBoulder
          bbox
          polygon
        }
        climbs {
          id
          name
          grades {
            ...ClimbDisciplineFields
          }
          safety
          type {
            ...ClimbTypeFields
          }
          metadata {
            leftRightIndex
          }
        }
      }
      authorMetadata {
        ... AuthorMetadataFields
      }
    }
  }`
