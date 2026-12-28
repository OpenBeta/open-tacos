import ModalWrapper from '@/app/[locale]/(default)/gallery/components/ModalWrapper'
import ModalContent from '@/app/[locale]/(default)/gallery/components/ModalContent'
import { usePhotoData } from '@/app/[locale]/(default)/gallery/hooks/usePhotoData'
import type { GalleryPageProps } from '@/app/[locale]/(default)/gallery/types'

import type { JSX } from 'react'

export default async function Modal ({ params, searchParams }: GalleryPageProps): Promise<JSX.Element | null> {
  const { uuid, photoId } = await params
  const { type: entityType = 'area' } = await searchParams

  const photoData = await usePhotoData(uuid, photoId, entityType)

  if (photoData == null) {
    return null
  }

  const { entityData, photos, currentPhoto, currentIndex, prevPhoto, nextPhoto } = photoData

  const { imageContent, sidebarContent } = ModalContent({
    entityData,
    currentPhoto,
    currentIndex,
    photos,
    prevPhoto,
    nextPhoto,
    uuid,
    entityType
  })

  return (
    <ModalWrapper
      imageContainer={imageContent}
      sidebarContainer={sidebarContent}
      prevPhoto={prevPhoto}
      nextPhoto={nextPhoto}
      currentIndex={currentIndex}
      totalPhotos={photos.length}
      uuid={uuid}
      entityType={entityType}
      basePath={`/gallery/${uuid}/modal`}
    />
  )
}
