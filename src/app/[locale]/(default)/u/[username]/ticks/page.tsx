import { getTranslations } from 'next-intl/server'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTicksByUser } from '@/js/graphql/api'
import { TickType } from '@/js/types'
import { UserTicksContent } from './UserTicksContent'

interface PageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata ({ params }: PageProps): Promise<Metadata> {
  const t = await getTranslations()
  const { username } = await params

  return {
    title: t('Logbook.pageTitle', { name: username }),
    description: t('Logbook.description', { name: username })
  }
}

export default async function UserTicksPage ({ params }: PageProps): Promise<React.JSX.Element> {
  const { username } = await params

  let ticks: TickType[] = []
  try {
    ticks = await getTicksByUser({ username })
  } catch (e) {
    console.error('Error fetching ticks:', e)
    notFound()
  }

  return <UserTicksContent username={username} ticks={ticks} />
}

// Enable ISR with 10 second revalidation (matches original)
export const revalidate = 10
