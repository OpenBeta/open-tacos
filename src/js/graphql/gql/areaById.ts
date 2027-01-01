import { gql } from '@apollo/client'

import { FRAGMENT_AUTHOR_METADATA } from './contribs'
import { FRAGMENT_MEDIA_WITH_TAGS } from './tags'
import { FRAGMENT_CLIMB_DISCIPLINES, FRAGMENT_CLIMB_TYPES } from './climbById'

const FRAGMENT_AREA_FIELDS = gql`
  ${FRAGMENT_CLIMB_DISCIPLINES}
  ${FRAGMENT_CLIMB_TYPES}
  ${FRAGMENT_AUTHOR_METADATA}
  fragment AreaFields on Area {
    id
    uuid
    areaName
    gradeContext
    totalClimbs
    aggregate {
      byGrade {
        count
        label
      }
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
          aid {
            total
          }
        }
    }
    metadata {
      areaId
      leaf
      isBoulder
      lat
      lng
      leftRightIndex
      polygon
      bbox
    }
    pathTokens
    ancestors
    organizations {
      orgId
      orgType
      associatedAreaIds
      displayName
      content {
        description
        donationLink
        email
        facebookLink
        hardwareReportLink
        instagramLink
        website
      }
    }
    climbs {
      id
      name
      fa
      grades {
        ...ClimbDisciplineFields
      }
      safety
      pitches { id pitchNumber }
      type {
        ...ClimbTypeFields
      }
      metadata {
        climbId
        leftRightIndex
      }
      content {
        description
      }
    }
    children {
      uuid
      areaName
      totalClimbs
      aggregate {
        byGrade { count label }
        byDiscipline {
          sport { total }
          trad { total }
          boulder { total }
          aid { total }
        }
      }
      metadata {
        areaId
        leaf
        isBoulder
        leftRightIndex
        lat
        lng
        bbox
        polygon
      }
      children {
        uuid
      }
      climbs {
        id
      }
    }
    content {
      description
      areaLocation
    }
    authorMetadata {
      ... AuthorMetadataFields
    }
  }
`

export const QUERY_AREA_BY_ID = gql`
  ${FRAGMENT_MEDIA_WITH_TAGS}
  ${FRAGMENT_AREA_FIELDS}
  query ($uuid: ID) {
    area(uuid: $uuid) {
      ...AreaFields
      media {
        ... MediaWithTagsFields
      }
    }
  }
  `

/**
 * Area query for the area page: fetch only 5 preview photos plus the total count
 * instead of every photo in the area subtree.
 */
/**
 * Area query for the edit dashboard: same editable area fields as the full
 * area query, without the full media payload.
 */
export const QUERY_AREA_EDIT = gql`
  ${FRAGMENT_AREA_FIELDS}
  query ($uuid: ID) {
    area(uuid: $uuid) {
      ...AreaFields
    }
  }
`

export const QUERY_AREA_PAGE_BY_ID = gql`
  ${FRAGMENT_MEDIA_WITH_TAGS}
  ${FRAGMENT_AREA_FIELDS}
  query ($uuid: ID) {
    area(uuid: $uuid) {
      ...AreaFields
      mediaPagination(input: { first: 5 }) {
        mediaConnection {
          edges {
            node {
              ... MediaWithTagsFields
            }
          }
          pageInfo {
            totalItems
            hasNextPage
          }
        }
      }
    }
  }
  `

/**
 * Why having 2 nearly identical queries?
 * TODO:  Combine this one and the main one above
 */
export const QUERY_AREA_FOR_EDIT = gql`
${FRAGMENT_CLIMB_DISCIPLINES}
${FRAGMENT_MEDIA_WITH_TAGS}
query AreaByID($uuid: ID) {
  area(uuid: $uuid) {
    id
    uuid
    areaName
    gradeContext
    media {
      ... MediaWithTagsFields
    }
    metadata {
      areaId
      leaf
      isBoulder
      lat
      lng
      leftRightIndex
    }
    pathTokens
    ancestors
    totalClimbs
    climbs {
      id
      name
      fa
      grades {
        ...ClimbDisciplineFields
      }
      safety
      pitches { id pitchNumber }
      type {
        ...ClimbTypeFields
      }
      metadata {
        climbId
        leftRightIndex
      }
      content {
        description
      }
    }
    children {
      uuid
      areaName
      totalClimbs
      children {
        uuid
      }
      climbs {
        id
      }
      metadata {
        leaf
        isBoulder
      }
    }
    content {
      description
      areaLocation
    }
  }
}`
