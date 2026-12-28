'use client'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import Layout from '@/components/layout'
import { LinkButton } from '@/components/ui/Button'

const Users = dynamic(async () => await import('@/components/basecamp/Users'), { ssr: false })
const Organizations = dynamic(async () => await import('@/components/basecamp/Organizations'), { ssr: false })

export default function Dashboard ({ section }: { section: 'users' | 'organizations' }): React.JSX.Element {
  const t = useTranslations()
  const organizations = section === 'organizations'
  return (
    <Layout contentContainerClass='content-default with-standard-y-margin' showFilterBar={false}>
      <div className='max-w-screen-2xl mx-auto px-4 flex flex-col items-center 2xl:px-8'>
        <div className='flex flex-row w-full'>
          <LinkButton href='/basecamp/users' className='btn btn-sm' buttonProps={{ disabled: !organizations }}>
            {t('Basecamp.users')}
          </LinkButton>
          <LinkButton href='/basecamp/organizations' className='btn btn-sm ml-4' buttonProps={{ disabled: organizations }}>
            {t('Basecamp.organizations')}
          </LinkButton>
        </div>
        {organizations ? <Organizations /> : <Users />}
      </div>
    </Layout>
  )
}
