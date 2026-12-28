'use client'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

/**
 * Show email on click to minimize spam
 */
export const ShowEmailJS: React.FC = () => {
  const t = useTranslations()
  const [email, setEmail] = useState < string | null>()

  return (<button onClick={() => setEmail('hello@openbeta.io')} className='btn btn-primary btn-sm btn-outline'>{t('Home.contact')} {email != null && <a href={`mailto:${email}`}>{email}</a>}</button>)
}
