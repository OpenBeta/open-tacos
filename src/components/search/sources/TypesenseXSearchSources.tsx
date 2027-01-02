import { AutocompleteSource } from '@algolia/autocomplete-js'
import { multiSearch, MultisearchReturnType } from '../../../js/typesense/TypesenseClient'
import { DefaultHeader, DefaultNoResult, ClimbItem, AreaItem, FAItem } from '../templates/ClimbResultXSearch'
import { TypesenseDocumentType, TypesenseAreaType, EntityType } from '../../../js/types'
import { decodeHtmlEntities, getAreaPageFriendlyUrl } from '@/js/utils'

export type OnSelectType = (props: TypesenseDocumentType | TypesenseAreaType) => void
/**
 * Call Typesense multi-sources search API and wrap the result in an array of Algolia.Source objects which contains matching climbs, areas, fa.
 * See also https://www.algolia.com/doc/ui-libraries/autocomplete/core-concepts/sources/
 * @param query search string
 * @param faSearch true | false For media tagging we set this to false to simplify the search results
 * @param onSearch optional callback invoked with the query when a result is selected
 * @see TypesenseClient.multiSearch()
 */
export const xsearchTypesense = async (query: string, onSelect: OnSelectType, faSearch: boolean = true, onSearch?: (query: string) => void): Promise<Array<AutocompleteSource<TypesenseDocumentType | TypesenseAreaType>>> => {
  const rs = await multiSearch(query)

  const climbs: AutocompleteSource<TypesenseDocumentType> = {
    sourceId: 'Climbs',
    getItems: ({ query }) => rs.climbs,
    getItemInputValue: ({ item }) => {
      return decodeHtmlEntities(item.climbName)
    },
    onSelect: ({ item, setIsOpen }) => {
      setIsOpen(false)
      onSearch?.(query)
      onSelect(item)
    },
    templates: {
      noResults: DefaultNoResult,
      item: ClimbItem,
      header: DefaultHeader
    }
  }

  const areas: AutocompleteSource<TypesenseAreaType> = {
    sourceId: 'Areas',
    getItems: ({ query }) => rs.areas,
    getItemInputValue: ({ item }) => {
      return decodeHtmlEntities(item.name)
    },
    onSelect: ({ item, setIsOpen }) => {
      setIsOpen(false)
      onSearch?.(query)
      onSelect(item)
    },
    templates: {
      noResults: DefaultNoResult,
      item: AreaItem,
      header: DefaultHeader
    }
  }

  const sources = [climbs, areas]

  if (faSearch) { // don't include FA source
    sources.push(makeFASource(rs, query, onSelect, onSearch))
  }

  // @ts-expect-error
  return sources
}

const makeFASource = (rs: MultisearchReturnType, query: string, onSelect: OnSelectType, onSearch?: (query: string) => void): AutocompleteSource<TypesenseDocumentType> => ({
  sourceId: 'FA',
  getItems: ({ query }) => rs.fa,
  getItemInputValue: ({ item }) => {
    return item.fa
  },
  onSelect: ({ item, setIsOpen }) => {
    setIsOpen(false)
    onSearch?.(query)
    onSelect(item)
  },
  templates: {
    noResults: DefaultNoResult,
    item: FAItem,
    header: DefaultHeader
  }
})

/**
 * Typesense result item => OpenBeta entity URL
 */
export const entityToUrl = (item: TypesenseAreaType | TypesenseDocumentType): string | undefined => {
  const { type } = item
  switch (type) {
    case EntityType.area:
    case EntityType.crag: {
      const { id, name } = item as TypesenseAreaType
      return getAreaPageFriendlyUrl(id, name)
    }
    case EntityType.climb:
      return `/climb/${(item as TypesenseDocumentType).climbUUID}`
    default: return undefined
  }
}
