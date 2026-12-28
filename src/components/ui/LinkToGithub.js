import { useTranslations } from 'next-intl'
import React from 'react'

function LinkToGithub ({ link, docType }) {
  const t = useTranslations()
  return (
    <div className='mt-5 border-t-2 pt-5'>
      {t('Editor.githubPrompt', { type: docType || t('Editor.documents') })}
      &nbsp;
      <a target='_blank' rel='noopener noreferrer' href={link}>
        <span
          className='ml-0.5 hover:underline cursor-pointer hover:text-purple-900 text-purple-600'
        >
          {t('Editor.github')}
        </span>
      </a>
    </div>
  )
}

export default LinkToGithub
