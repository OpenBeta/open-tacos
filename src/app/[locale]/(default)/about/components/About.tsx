import { useTranslations } from 'next-intl'
import React, { ReactNode } from 'react'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'

import bouldering from '@/public/ray-phung-bouldering.jpg'
import LightBulbSvg from '@/assets/illustrations/brainstorming-31'
import EcologySvg from '@/assets/illustrations/ecology-46'
import DiversitySvg from '@/assets/illustrations/diversity-1-69'

export function About (): ReactNode {
  const t = useTranslations()
  return (
    <>
      <section className='border border-neutral  bg-base-100'>
        <div className='default-page-margins'>
          <div className='max-w-full mx-auto block lg:grid lg:grid-cols-2'>
            <div className='lg:border-r p-12 border-neutral'>
              <DetailCard
                icon={
                  <div className='bg-blue-500'>
                    <LightBulbSvg className='w-40 block mx-auto stroke-slate-800' />
                  </div>
                }
                title={t('About.knowledge')}
                description={t('About.dataLicense')}
              />
            </div>
            <div className='p-12'>
              <DetailCard
                icon={
                  <div className='bg-green-600'>
                    <EcologySvg className='mx-auto block w-40 stroke-slate-800' />
                  </div>
                }
                title={t('About.contribute')}
                description={<>{t('About.contributions')} <a href='https://github.com/orgs/OpenBeta/projects/8' target='_blank' rel='noreferrer' className='underline'>{t('About.projectBoard')}</a>.</>}
              />
            </div>
          </div>

        </div>

      </section>
      <section className='border-l border-r border-b border-neutral  bg-base-100'>
        <div className='default-page-margins'>
          <div className='max-w-full mx-auto block lg:grid lg:grid-cols-2'>
            <div className='md:border-r p-12 border-neutral'>
              <DetailCard
                icon={
                  <div className='bg-accent/90'>
                    <DiversitySvg className='mx-auto block w-48 stroke-slate-800' />
                  </div>
                }
                title={t('About.donate')}
                description={<>{t('About.funding')}  <i>{t('About.donations')}</i><br /> <a href='https://opencollective.com/openbeta' className='mt-4 btn btn-sm btn-primary'>{t('About.donateNow')}</a></>}
              />
            </div>
            <div className='relative bg-black'>
              <div className='relative block'>
                <Image
                  src={bouldering}
                  alt={t('About.climber')}
                  width={700}
                />
                <div className='absolute left-0 bottom-0 bg-base-200/80 p-2 text-xs'>
                  <Link href='/climb/197b6958-c871-5c81-b463-d493d7515656' className='block'>Flyboy (Bishop, California)</Link>
                  <a href='https://www.instagram.com/rayphungphoto/' target='_blank' rel='noreferrer' className='font-semibold'>&copy; Ray Phung</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

const DetailCard: React.FC<{ title: string, description: string | ReactNode, icon: ReactNode }> = ({ title, description, icon }) => (
  <>
    {icon}
    <h3 className='text-2xl font-semibold tracking-tighter text-primary/80 pt-6 pb-2'>{title}</h3>
    <p>{description}</p>
  </>
)
