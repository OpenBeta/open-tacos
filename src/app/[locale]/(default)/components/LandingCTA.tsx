import { useTranslations } from 'next-intl'
export const CodeContributorsAction: React.FC = () => {
  const t = useTranslations()
  return (
    <>
      <a href='https://docs.openbeta.io/how-to-contribute/overview' className='text-sm underline'>{t('Home.onboarding')}</a>
      <a className='btn btn-primary btn-sm btn-outline' href='https://github.com/orgs/OpenBeta/'>GitHub</a>
    </>
  )
}

export const DonateButton: React.FC = () => {
  const t = useTranslations()
  return (<a className='btn btn-outline btn-sm bg-emerald-500 border-b-2 px-4' href='https://opencollective.com/openbeta'>{t('About.donate')}</a>)
}
