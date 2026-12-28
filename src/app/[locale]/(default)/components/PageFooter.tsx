'use client'
import { useTranslations } from 'next-intl'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'
import { Logo, LogoSize } from '../header'
/**
 * Page footer
 */
export const PageFooter: React.FC = () => {
  const t = useTranslations('Navigation')
  return (
    <footer className='relative footer p-10 bg-base-content text-base-100'>
      <aside>
        <div className='border-2 border-accent py-3 pl-2 pr-4 rounded-full'><Logo size={LogoSize.md} className='fill-accent' /></div>
        <p><span className='font-semibold text-lg'>OpenBeta</span><br /><span className='tracking-tight font-sm'>{t('tagline')}</span></p>
        <LanguageSwitcher />
      </aside>
      <nav>
        <header className='footer-title'>{t('contribute')}</header>
        <a className='link link-hover' href='https://docs.openbeta.io/how-to-contribute/general-onboarding'>{t('howTo')}</a>
        <a className='link link-hover' href='https://docs.openbeta.io/how-to-contribute/dev-onboarding'>{t('developers')}</a>
      </nav>
      <nav>
        <header className='footer-title'>{t('social')}</header>
        <a className='link link-hover' href='https://community.openbeta.io/'>{t('forums')}</a>
        <a className='link link-hover' href={process.env.NEXT_PUBLIC_DISCORD_INVITE}>{t('chat')}</a>
        <a className='link link-hover' href='https://www.instagram.com/openbetaproject/'>Instagram</a>
        <a className='link link-hover' href='https://www.linkedin.com/company/openbetahq/'>LinkedIn</a>
        <a className='link link-hover' href='https://twitter.com/openbetahq'>Twitter</a>
      </nav>
      <nav>
        <header className='footer-title'>{t('org')}</header>
        <a className='link link-hover' href='https://collective.openbeta.io/about'>{t('aboutUs')}</a>
        <a className='link link-hover' href='http://openbeta.io/blog/openbeta-vs-mountain-project-vs-thecrag'>{t('compare')}</a>
        <a className='link link-hover' href='https://openbeta.substack.com/'>{t('blog')}</a>
        <a className='link link-hover' href='https://opencollective.com/openbeta'>{t('donate')}</a>
        <a className='link link-hover' href='https://opencollective.com/openbeta/contribute/t-shirt-31745'>{t('buyShirt')}</a>
        <a className='link link-hover' href='/partner-with-us/'>{t('partner')}</a>
      </nav>
      <nav>
        <header className='footer-title'>{t('source')}</header>
        <a className='link link-hover' href='https://github.com/OpenBeta/'>{t('github')}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/open-tacos'>{t('catalog')}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/openbeta-graphql'>{t('api')}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/sandbag'>{t('sandbag')}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/docs.openbeta.io'>{t('docsSite')}</a>
      </nav>
    </footer>
  )
}
