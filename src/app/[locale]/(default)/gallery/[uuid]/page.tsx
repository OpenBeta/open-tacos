import { getTranslations } from 'next-intl/server'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { fetchGalleryData } from '../util/galleryUtils'
import GalleryModalOpener from '../components/GalleryModalOpener'
import { decodeHtmlEntities } from '@/js/utils'

import type { JSX } from 'react'

export const revalidate = 3600 // Revalidate every hour

interface GalleryPageProps {
  params: Promise<{
    uuid: string
  }>
  searchParams: Promise<{
    type?: 'area' | 'climb'
    photoId?: string
  }>
}

export async function generateMetadata (
  { params, searchParams }: GalleryPageProps
): Promise<Metadata> {
  const t = await getTranslations()
  const { uuid } = await params
  const { type = 'area' } = await searchParams

  if (uuid === undefined) {
    return { title: t('Common.gallery') }
  }

  const gallery = await fetchGalleryData(uuid, type)

  if (gallery === null) {
    return { title: t('Gallery.notFound') }
  }

  return {
    title: t('Gallery.title', { name: gallery.name }),
    description: t('Gallery.description', { name: gallery.name })
  }
}

export default async function GalleryPage ({
  params,
  searchParams
}: GalleryPageProps): Promise<JSX.Element> {
  const t = await getTranslations()
  const { uuid } = await params
  const { type = 'area', photoId } = await searchParams

  if (uuid === undefined) {
    notFound()
  }

  const gallery = await fetchGalleryData(uuid, type)

  if (gallery === null || gallery.mediaList.length === 0) {
    return (
      <div className='min-h-screen bg-base-100 flex items-center justify-center'>
        <div className='text-center space-y-4'>
          <h1 className='text-2xl font-bold'>{t('Gallery.empty')}</h1>
          <p className='text-base-content/60'>
            {t('Gallery.emptyText', { type: gallery?.type ?? 'location' })}
          </p>
          <Link href='/' className='btn btn-primary'>
            {t('Gallery.backHome')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <GalleryModalOpener uuid={uuid} photoId={photoId} type={type} />
      <div className='min-h-screen bg-base-100 py-8 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-7xl mx-auto'>
          {/* Navigation */}
          <div className='mb-6'>
            <Link
              href={`/${type}/${uuid}/${gallery.slug}`}
              className='text-ob-primary hover:opacity-80 text-sm'
            >
              {t('Gallery.returnTo', { name: gallery.name })}
            </Link>
          </div>

          {/* Header */}
          <div className='mb-8'>
            <h1 className='text-3xl font-bold text-base-content mb-2'>
              {t('Gallery.title', { name: gallery.name })}
            </h1>
            <p className='text-base-content/60'>
              {t('Gallery.count', { count: gallery.mediaList.length })}
            </p>
          </div>

          {/* Gallery Grid */}
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
            {gallery.mediaList.map((media, index) => {
              const rawMediaTitle = media.entityTags?.[0]?.climbName ?? media.entityTags?.[0]?.areaName
              const mediaTitle = rawMediaTitle == null ? undefined : decodeHtmlEntities(rawMediaTitle)
              return (
                <Link
                  key={media.id}
                  href={`/gallery/${uuid}/modal/${media.id}?type=${type}`}
                  className='group relative aspect-square overflow-hidden rounded-lg bg-base-200 hover:shadow-lg transition-shadow'
                >
                  <Image
                    src={media.mediaUrl}
                    alt={mediaTitle ?? t('Gallery.numbered', { count: index + 1 })}
                    fill
                    className='object-cover group-hover:scale-105 transition-transform'
                    sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                    priority={index < 4}
                  />
                  {mediaTitle != null && (
                    <div className='absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end'>
                      <p className='text-white p-3 text-sm line-clamp-2'>
                        {mediaTitle}
                      </p>
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}
