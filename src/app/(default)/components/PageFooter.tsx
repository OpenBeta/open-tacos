'use client'
import { useNavigationLanguage } from '@/js/navigation/NavigationLanguage'
import { Logo, LogoSize } from '../header'
/**
 * Page footer
 */
export const PageFooter: React.FC = () => {
  const { text, language, changeLanguage } = useNavigationLanguage()
  return (
    <footer lang={language} className='relative footer p-10 bg-base-content text-base-100'>
      <aside>
        <div className='border-2 border-accent py-3 pl-2 pr-4 rounded-full'><Logo size={LogoSize.md} className='fill-accent' /></div>
        <p><span className='font-semibold text-lg'>OpenBeta</span><br /><span className='tracking-tight font-sm'>{text.tagline}</span></p>
        <label className='flex flex-col gap-1'>
          {text.language}
          <select
            className='select select-sm bg-base-100 text-base-content'
            value={language}
            onChange={event => changeLanguage(event.target.value)}
          >
            <option lang='en' value='en'>English</option>
            <option lang='es' value='es'>Español</option>
          </select>
        </label>
      </aside>
      <nav>
        <header className='footer-title'>{text.contribute}</header>
        <a className='link link-hover' href='https://docs.openbeta.io/how-to-contribute/general-onboarding'>{text.howTo}</a>
        <a className='link link-hover' href='https://docs.openbeta.io/how-to-contribute/dev-onboarding'>{text.developers}</a>
      </nav>
      <nav>
        <header className='footer-title'>{text.social}</header>
        <a className='link link-hover' href='https://community.openbeta.io/'>{text.forums}</a>
        <a className='link link-hover' href={process.env.NEXT_PUBLIC_DISCORD_INVITE}>{text.chat}</a>
        <a className='link link-hover' href='https://www.instagram.com/openbetaproject/'>Instagram</a>
        <a className='link link-hover' href='https://www.linkedin.com/company/openbetahq/'>LinkedIn</a>
        <a className='link link-hover' href='https://twitter.com/openbetahq'>Twitter</a>
      </nav>
      <nav>
        <header className='footer-title'>{text.org}</header>
        <a className='link link-hover' href='https://collective.openbeta.io/about'>{text.aboutUs}</a>
        <a className='link link-hover' href='http://openbeta.io/blog/openbeta-vs-mountain-project-vs-thecrag'>{text.compare}</a>
        <a className='link link-hover' href='https://openbeta.substack.com/'>{text.blog}</a>
        <a className='link link-hover' href='https://opencollective.com/openbeta'>{text.donate}</a>
        <a className='link link-hover' href='https://opencollective.com/openbeta/contribute/t-shirt-31745'>{text.buyShirt}</a>
        <a className='link link-hover' href='/partner-with-us/'>{text.partner}</a>
      </nav>
      <nav>
        <header className='footer-title'>{text.source}</header>
        <a className='link link-hover' href='https://github.com/OpenBeta/'>{text.github}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/open-tacos'>{text.catalog}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/openbeta-graphql'>{text.api}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/sandbag'>{text.sandbag}</a>
        <a className='link link-hover' href='https://github.com/OpenBeta/docs.openbeta.io'>{text.docsSite}</a>
      </nav>
    </footer>
  )
}
