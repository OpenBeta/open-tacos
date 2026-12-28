'use client'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { MediaWithTags } from '@/js/types'

import type { JSX } from 'react'

interface PhotoDisplayProps {
  photo: MediaWithTags
  name: string
  currentIndex: number
  totalPhotos: number
}

export default function PhotoDisplay ({
  photo,
  name,
  currentIndex,
  totalPhotos
}: PhotoDisplayProps): JSX.Element {
  const t = useTranslations()
  return (
    <div className='relative w-full h-full bg-base-200 overflow-hidden flex items-center justify-center'>
      {photo.mediaUrl !== undefined && (
        <Image
          src={photo.mediaUrl}
          alt={t('Gallery.alt', { index: currentIndex + 1, total: totalPhotos, name })}
          fill
          sizes='(max-width: 640px) 100vw, 70vw'
          className='object-contain'
          priority
        />
      )}
    </div>
  )
}
