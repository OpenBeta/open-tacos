import { ReactElement } from 'react'
import { Metadata } from 'next'

import { getChangeHistoryServerSide } from '@/js/graphql/contribAPI'
import RecentChangeHistory from '@/components/edit/RecentChangeHistory'

export const metadata: Metadata = {
  title: 'Contribute to OpenBeta',
  description: 'Share your climbing adventure photos and contribute to the climbing route catalog.'
}

export const revalidate = 1800

export default async function Page (): Promise<ReactElement<any>> {
  const history = await getChangeHistoryServerSide()
  return (
    <section className='max-w-lg mx-auto w-full'>
      <h2 className='px-4 sm:px-0'>Recent history</h2>
      <RecentChangeHistory history={history} />
    </section>
  )
}
