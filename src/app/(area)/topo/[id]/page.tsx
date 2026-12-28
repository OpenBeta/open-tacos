import { notFound } from 'next/navigation'
import { getArea } from '@/js/graphql/getArea'
import { decodeHtmlEntities } from '@/js/utils'
import { GalleryThumbnails } from './components/GalleryThumbnails'

import type { JSX } from 'react'

interface TopoPageParams {
  params: Promise<{ id: string }>
}

export default async function TopoPage ({ params }: TopoPageParams): Promise<JSX.Element> {
  const { id } = await params
  const pageData = await getArea(id)
  if (pageData == null || pageData.area == null) {
    notFound()
  }
  const { area } = pageData
  return (
    <article className='default-page-margins mt-6'>
      <h1 className='mt-4'>{decodeHtmlEntities(area.areaName)}</h1>
      <GalleryThumbnails {...area} />
    </article>
  )
}
