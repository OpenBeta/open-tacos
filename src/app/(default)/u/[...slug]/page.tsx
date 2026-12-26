import { notFound, redirect } from 'next/navigation'

import PublicProfile from '@/components/users/PublicProfile'
import DynamicComponent from '../../components/media/UserGalleryClient'
import useUserProfileCmd from '@/js/hooks/useUserProfileCmd'
import { UserPublicPage } from '@/js/types/User'

import type { JSX } from 'react'

async function getUserPublicPage (uid: string): Promise<UserPublicPage> {
  const { getUserPublicPage } = useUserProfileCmd({ accessToken: '' })
  return await getUserPublicPage(uid)
}

export async function generateStaticParams (): Promise<Array<{ slug: string[] }>> {
  const csvStr = process.env.PREBUILD_PROFILES
  if (csvStr == null || csvStr.trim() === '') return []

  return csvStr.split(',').map((username) => ({
    slug: [username.trim()]
  }))
}

export default async function UserHomePage ({ params }: { params: Promise<{ slug: string[] }> }): Promise<JSX.Element> {
  const resolvedParams = await params
  const uid = resolvedParams.slug?.[0] ?? null
  const postId = resolvedParams.slug?.[1] ?? null

  if (uid == null) {
    notFound()
  }

  if (postId != null && resolvedParams.slug?.[2] !== 'gallery') {
    redirect(`/p/${uid}/${postId}`)
  }

  let userPublicPage: UserPublicPage
  try {
    userPublicPage = await getUserPublicPage(uid)
  } catch (e) {
    if (/not found/i.test((e as Error).message)) {
      notFound()
    }
    throw e
  }

  return (
    <>
      <div className='max-w-screen-2xl mx-auto flex flex-col items-center 2xl:px-8 py-4'>
        <PublicProfile userProfile={userPublicPage?.profile} />
        <DynamicComponent uid={uid} postId={postId} userPublicPage={userPublicPage} />
      </div>
    </>
  )
}
