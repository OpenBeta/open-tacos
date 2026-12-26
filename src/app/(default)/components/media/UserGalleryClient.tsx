'use client'
import dynamic from 'next/dynamic'

import type { UserGalleryProps } from './UserGallery'

const UserGalleryClient = dynamic<UserGalleryProps>(
  async () => await import('./UserGallery').then((module) => module.default),
  { ssr: false }
)

export default UserGalleryClient
