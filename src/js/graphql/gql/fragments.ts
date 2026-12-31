import { gql } from '@apollo/client'

/**
 * A place for all reusable GQL queries and mutation.
 * Todo: separate them by feature/function
 */

export const CORE_CRAG_FIELDS = gql`
  fragment CoreCragFields on Area {
    areaName
    id
    uuid
    totalClimbs
    pathTokens
    metadata {
      lat
      lng
      areaId
    }
    aggregate {
      byDiscipline {
        sport {
          total
          bands {
            advanced
            beginner
            expert
            intermediate
          }
        }
        trad {
          total
          bands {
            advanced
            beginner
            expert
            intermediate
          }
        }
        boulder {
          total
          bands {
            advanced
            beginner
            expert
            intermediate
          }
        }
        tr {
          total
          bands {
            advanced
            beginner
            expert
            intermediate
          }
        }
      }
      byGradeBand {
        advanced
        beginner
        expert
        intermediate
      }
    }
  }
`

export const QUERY_CRAGS_WITHIN = gql`
  query ($filter: SearchWithinFilter) {
    cragsWithin(filter: $filter) {
      areaName
      uuid
      totalClimbs
      density
      metadata {
        lat
        lng
        areaId
        leaf
      }
    }
  }
`

export const MUTATION_IMPORT_TICKS = gql`
mutation ImportTicks($input: [Tick]) {
  importTicks(input: $input) {
    _id
    userId
    name
    notes
    climbId
    style
    attemptType
    dateClimbed
    grade
  }
}`

export const MUTATION_IMPORT_TICKS_APPEND = gql`
mutation ImportTicksAppend($input: [Tick]) {
  importTicks(input: $input, append: true) {
    _id
    userId
    name
    notes
    climbId
    style
    attemptType
    dateClimbed
    grade
  }
}`

export const MUTATION_ADD_TICK = gql`
mutation AddTick($input: Tick) {
  addTick(input: $input) {
    _id
    userId
    name
    notes
    climbId
    style
    attemptType
    dateClimbed
    grade
    source
  }
}`

export const MUTATION_EDIT_TICK = gql`
mutation EditTick($input: TickFilter) {
  editTick(input: $input) {
    _id
    userId
    name
    notes
    climbId
    style
    attemptType
    dateClimbed
    grade
    source
  }
}`

export const QUERY_TICKS_BY_USER_AND_CLIMB = gql`
query userTicksByClimbId($userId: String, $climbId: String) {
  userTicksByClimbId(userId: $userId, climbId: $climbId) {
    _id
    name
    notes
    climbId
    style
    attemptType
    dateClimbed
    grade
    userId
    source
  }
}
`

export const QUERY_TICKS_BY_USER = gql`
query userTicks($userId: MUUID, $username: String, $limit: Int, $offset: Int) {
  userTicks(userId: $userId, username: $username, limit: $limit, offset: $offset) {
    _id
    name
    notes
    climbId
    style
    attemptType
    dateClimbed
    grade
    userId
  }
}
`

export const MUTATION_REMOVE_TICK_BY_ID = gql`
mutation deleteTick($_id: ID!) {
  deleteTick(_id: $_id) {
    _id
    removed
  }
}
`

export const QUERY_ALL_COUNTRIES = gql`
  query countries {
    countries {
      areaName
      uuid
      totalClimbs
      metadata {
        lat
        lng
        areaId
      }
    }
  }
`
