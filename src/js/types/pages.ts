export interface PageSlugType {
  slug: string []
}

export interface PageWithCatchAllUuidProps {
  params: Promise<PageSlugType & { locale: string }>
}
