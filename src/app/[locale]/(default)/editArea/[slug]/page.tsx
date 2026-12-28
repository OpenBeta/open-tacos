import { redirect, notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

export interface DashboardPageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function AreaEditPage ({ params }: DashboardPageProps): Promise<any> {
  const { slug } = await params
  if (slug == null) {
    notFound()
  }
  redirect(`/editArea/${slug}/general`)
}
