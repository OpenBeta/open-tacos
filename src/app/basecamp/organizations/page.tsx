'use client'
import nextDynamic from 'next/dynamic'
import Layout from '@/components/layout'
import SeoTags from '@/components/SeoTags'
import { LinkButton } from '@/components/ui/Button'

import type { JSX } from 'react'

const DynamicOrganizations = nextDynamic(
  async () => await import('@/components/basecamp/Organizations'),
  { ssr: false }
)

export default function OrganizationsPage (): JSX.Element {
  return (
    <>
      <SeoTags
        description='Share your climbing adventure photos and contribute to the Wiki.'
        title='Organization Management'
      />

      <Layout
        contentContainerClass='content-default with-standard-y-margin'
        showFilterBar={false}
      >
        <div className='max-w-screen-2xl mx-auto px-4 flex flex-col items-center 2xl:px-8'>
          <div className='flex flex-row w-full'>
            <LinkButton
              href='/basecamp/users'
              className='btn btn-sm btn-outline'
            >
              Users
            </LinkButton>
            <LinkButton
              href='/basecamp/organizations'
              className='btn btn-sm btn-outline ml-4'
              buttonProps={{ disabled: true }}
            >
              Organizations
            </LinkButton>
          </div>
          <DynamicOrganizations />
        </div>
      </Layout>
    </>
  )
}
