import slugify from 'slugify'
import { notFound } from 'next/navigation'
import { validate } from 'uuid'
import { type Locale, formatDistanceToNowStrict, differenceInYears, format } from 'date-fns'

import { ClimbTypeToColor } from './constants'
import { AreaType, ClimbType, ClimbDisciplineRecord, ClimbDiscipline, MediaWithTags, MediaConnection, AreaMetadataType } from './types'
import { PageSlugType } from './types/pages'

/**
 * Given a path or parent id and the type of the page generate the GitHub URL
 * @param {String} pathOrParentId from createNodeField in gatsby-node.js
 * @param {String} fileName the file name of the markdown file without extension
 */
export const pathOrParentIdToGitHubLink = (pathOrParentId: string, fileName: string): string => {
  const baseUrl =
    'https://github.com/OpenBeta/opentacos-content/blob/develop/content/'
  return `${baseUrl}${pathOrParentId}/${fileName}.md`
}
interface PercentAndColor {
  percents: number[]
  colors: string[]
}

/**
 * Given an array of objects that are climbs, generate the percents
 * and colors of all the types of climbs. This is used in the BarPercent
 * component.
 * @param {Object[]} climbs, these are the nodes {frontmatter, fields} format
 * @returns {percents: [], colors:[]}
 */
export const computeClimbingPercentsAndColors = (climbs: ClimbType[]): PercentAndColor => {
  const typeToCount: { [key: string]: number } = {}
  climbs.forEach((climb) => {
    const { type } = climb

    Object.entries(type).reduce<Record<string, number>>(
      (acc: { [key: string]: number }, [key, discipline]: [string, boolean]) => {
        if (!discipline) return acc
        if (acc[key] !== undefined) {
          acc[key] = acc[key] + 1
        } else {
          acc[key] = 1
        }
        return acc
      }, typeToCount)
  })
  const counts: number[] = Object.values(typeToCount)
  const reducer = (accumulator: number, currentValue: number): number => accumulator + currentValue
  const totalClimbs = counts.reduce(reducer, 0)
  const percents = counts.map((count) => {
    return (count / totalClimbs) * 100
  })
  const colors = Object.keys(typeToCount).map((key) => {
    // @ts-expect-error
    return ClimbTypeToColor[key]
  })
  return {
    percents,
    colors
  }
}

/**
 * Given a set of climbs, map them back to their parent areas. For each
 * parent area compute the percents and colors for all of the types of climbs
 * within the area.
 * @param {Object[]} climbs - These are the values within the frontmatter object
 * @returns Object
//  */
// export const computeStatsBarPercentPerAreaFromClimbs = (climbs: Climb[]):Record<string, PercentAndColor> => {
//   const areasToClimbs = {}
//   const areasToPercentAndColors = {}

//   // map each climb to the area
//   climbs.forEach( climb => {
//     const parentId = climb.parent
//     if (areasToClimbs[parentId] !== undefined) {
//       areasToClimbs[parentId].push(node.frontmatter)
//     } else {
//       areasToClimbs[parentId] = [node.frontmatter]
//     }
//   })

//   // compute the stats and percent per area
//   // do a little formatting to  reuse the helper function
//   Object.keys(areasToClimbs).forEach((key) => {
//     const formatted = areasToClimbs[key].map((c) => {
//       return {
//         node: {
//           frontmatter: c
//         }
//       }
//     })
//     areasToPercentAndColors[key] = computeClimbingPercentsAndColors(formatted)
//   })

//   return areasToPercentAndColors
// }

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0'
}

/**
 * Decode common HTML entities in user-generated names.
 *
 * The backend/imported data can contain HTML-escaped names such as `&amp;`,
 * which React otherwise renders literally. This is a pure, SSR-safe,
 * single-pass decoder so client and server output match.
 */
export const decodeHtmlEntities = (value: string | null | undefined): string => {
  if (value == null) return ''
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]+);/gi, (match, entity: string) => {
    if (entity.startsWith('#')) {
      const isHex = entity[1]?.toLowerCase() === 'x'
      const codePoint = parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10)
      if (
        !Number.isInteger(codePoint) ||
        codePoint <= 0 ||
        codePoint > 0x10FFFF ||
        (codePoint >= 0xD800 && codePoint <= 0xDFFF)
      ) {
        return match
      }
      return String.fromCodePoint(codePoint)
    }
    return HTML_ENTITIES[entity.toLowerCase()] ?? match
  })
}

/**
 * Remove leading (6) or (aa) from an area or climb name
 * @param {String} s
 */
export const sanitizeName = (s: string): string =>
  decodeHtmlEntities(s).replace(/^(?:(?:\(.{1,3}\)\s*)|(?:(?:\d?[1-9]|[1-9]0):\s*)|(?:[a-z]{1,2}\.\s+)|(?:[A-Z]\.(?![A-Za-z]\.)\s*))/, '')

export const getSlug = (areaID: string, isLeaf: boolean, childAreasCount: number = -1): string => {
  const type = isLeaf || childAreasCount === 0 ? 'crag' : 'areas'
  return `/${type}/${areaID}`
}

function debouncePromise (fn: Function, time: number): any {
  let timerId: ReturnType<typeof setTimeout>

  // @ts-expect-error
  return async function debounced (...args) {
    clearTimeout(timerId)

    return await new Promise((resolve) => {
      timerId = setTimeout(() => resolve(fn(...args)), time)
    })
  }
}

export const debounced = debouncePromise(async (items: object[]): Promise<object[]> => await Promise.resolve(items), 300)

/**
 * Convert record of climbing disciplines to an array
 * @param {ClimbDisciplineRecord} types
 * @returns {ClimbDiscipline[]}
 */
export function getDisciplineList (type: Partial<ClimbDisciplineRecord>): ClimbDiscipline[] {
  const set: ClimbDiscipline[] = []
  for (const discipline of Object.keys(type) as ClimbDiscipline[]) {
    // stricter assertion so we don't include __typename
    if (type[discipline] === true) {
      set.push(discipline)
    }
  }
  return set
}

const regUsername = /^[a-zA-Z0-9]+([_\\.-]?[a-zA-Z0-9])*$/i
const regUsernameKeywords = /openbeta|0penbeta|admin/i

/**
 * Username validation
 * Only does format validation, does not check against database
 * or anything like that.
 *
 * @param uid
 * @returns true if has valid format
 */
export const checkUsername = (uid: string): boolean => {
  return uid != null && uid.length <= 30 &&
  !regUsernameKeywords.test(uid) &&
  regUsername.test(uid)
}

/**
 * Website URL validation and correction.
 * Websites are validated with the URL function.
 * Upon the first failure, a prefix of https:// will be added and the function will be called again.
 * On the second failure null is returned.
 *
 * @param url
 * @returns a potentially altered valid url if immediately possible, null otherwise
 */
export const checkWebsiteUrl = (url: string | null | undefined, allowRetest?: boolean): string | null => {
  if (typeof url !== 'string') return null

  try {
    const test = new URL(url)

    // We disallow arbitrary protocols, only allow https.
    if (test.protocol !== 'https:') {
      return null // disallow arbitrary protocols
    }

    return test.href
  } catch {
    // Endless recurse prevention
    if (allowRetest !== false) {
      // Try again with https prepended.
      const reTest = checkWebsiteUrl('https://' + url, false)
      if (reTest !== null) {
        return reTest
      }
    }

    return null
  }
}

/**
 *
 * @param dateUploaded
 * @returns string formatted like "9 days ago, 4 months ago, 8 seconds ago, etc."
 */
export const getUploadDateSummary = (dateUploaded: Date, locale?: Locale): string => {
  dateUploaded = new Date(dateUploaded)
  const currentTime = new Date()
  if (differenceInYears(currentTime, dateUploaded) >= 1) {
    return format(dateUploaded, 'MMM yyyy', { locale })
  }
  return formatDistanceToNowStrict(dateUploaded, { locale, addSuffix: true })
}

/**
 *
 * @param type
 * @param dest
 * @returns url for the given destination type (area or climb) and destination uid
 */
export const urlResolver = (type: number, dest: string | null, name: string): string | null => {
  if (dest == null) return null
  switch (type) {
    case 0:
      return `/climb/${dest}`
    case 1:
      return getAreaPageFriendlyUrl(dest, name)
    case 3:
      return `/u/${dest}`
    default:
      return null
  }
}

/**
 * Create a Google Maps link from latitude and longitude
 */
export const getMapHref = ({ lat, lng }: { lat: number, lng: number }): string => {
  return `https://www.google.com/maps/place/${lat},${lng}`
}

/**
 * Sort list by its left to right index.
 * @param locales array of climbs or areas
 * @returns sorted array
 */
export function sortByLeftRightIndex<T extends AreaType | ClimbType> (locales: T[]): T[] {
  return locales.slice().sort(compareFn)
}

function compareFn<T extends AreaType | ClimbType> (a: T, b: T): number {
  return (a.metadata.leftRightIndex - b.metadata.leftRightIndex)
}

/**
 * Remove non-true and __typename fields from climb disciplines object.  See https://github.com/apollographql/apollo-client/issues/1913
 * @param discplines
 * @returns disciplines object without __typename if exists
 */
export const removeTypenameFromDisciplines = (discplines: ClimbDisciplineRecord): Partial<ClimbDisciplineRecord> => {
  const omitTypename = (key: string, value: boolean): boolean | undefined => (key === '__typename' || !value ? undefined : value)
  return JSON.parse(JSON.stringify(discplines), omitTypename)
}

/**
 * Convert Relay edges to media array
 * @param edges
 * @returns Media with atgs array
 */
export const relayMediaConnectionToMediaArray = (mediaConnection: MediaConnection): MediaWithTags[] => {
  if (mediaConnection == null) return []
  return mediaConnection.edges.map(entry => entry.node)
}

/**
 * Convert climb/area name to url-friendly slug
 * @param name
 */
export const getFriendlySlug = (name: string): string => slugify(decodeHtmlEntities(name), { lower: true, strict: true }).substring(0, 50)

/**
 * Return the area page url with a trailing friendly area name
 * @param uuid page id
 * @param areaName area name
 * @returns `/area/<area uuid>/<slugified area name>`
 */
export const getAreaPageFriendlyUrl = (uuid: string, areaName: string): string => `/area/${uuid}/${getFriendlySlug(areaName)}`

/**
 * Return the climb page url with a trailing friendly name
 * @param uuid page id
 * @param climbName climb name
 * @returns `/area/<area uuid>/<slugified area name>`
 */
export const getClimbPageFriendlyUrl = (uuid: string, climbName: string): string => `/climb/${uuid}/${getFriendlySlug(climbName)}`

/**
 * Invalidate area page cache
 */
export const invalidateAreaPageCache = async (uuid: string): Promise<void> => {
  try {
    await fetch(`/api/invalidateAreaPageCache?uuid=${uuid}`, { cache: 'no-store' })
  } catch (e) {
    console.log('Error invalidating area page cache', e)
  }
}

/**
 * Invalidate climb page cache
 */
export const invalidateClimbPageCache = async (uuid: string): Promise<void> => {
  try {
    await fetch(`/api/invalidateClimbPageCache?uuid=${uuid}`, { cache: 'no-store' })
  } catch (e) {
    console.log('Error invalidating climb page cache', e)
  }
}

/**
 * Invalidate home page cache
 */
export const invalidateHomePageCache = async (): Promise<void> => {
  try {
    await fetch('/api/invalidateHomePageCache', { cache: 'no-store' })
  } catch (e) {
    console.log('Error invalidating home page cache', e)
  }
}

/**
 * Comparator for sorting climbs by leftRightIndex.
 */
export const climbLeftRightIndexComparator = (a: ClimbType, b: ClimbType): number => {
  const aIndex = a.metadata.leftRightIndex ?? -1
  const bIndex = b.metadata.leftRightIndex ?? -1
  if (aIndex < bIndex) return -1
  else if (aIndex > bIndex) return 1
  return 0
}

export interface SortableAreaType { metadata: Pick<AreaMetadataType, 'leftRightIndex' | 'areaId'> }

export const areaLeftRightIndexComparator = (a: SortableAreaType, b: SortableAreaType): number => {
  const aIndex = a.metadata.leftRightIndex ?? -1
  const bIndex = b.metadata.leftRightIndex ?? -1
  if (aIndex < bIndex) return -1
  else if (aIndex > bIndex) return 1
  return 0
}
/**
 * Extract and validate uuid as the first param in a catch-all route
 */
export const parseUuidAsFirstParam = ({ params }: { params: PageSlugType }): string => {
  if (params.slug == null || params.slug?.length === 0) {
    notFound()
  }

  const uuid = params.slug[0]
  if (!validate(uuid)) {
    console.error('Invalid uuid', uuid)
    notFound()
  }
  return uuid
}
