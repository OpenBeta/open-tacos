import { useTranslations } from 'next-intl'
import React from 'react'
import { XCircle } from '@phosphor-icons/react/dist/ssr'

/**
 * Suppress banner button
 */
export const SuppressButton: React.FC<{ onClick: React.MouseEventHandler<HTMLButtonElement> }> = ({ onClick }) => {
  const t = useTranslations()
  return (
    <button
      className='btn btn-link btn-sm btn-primary font-light text-xs'
      onClick={onClick}
    >
      {t('Home.dismiss')} <XCircle size={32} weight='light' />
    </button>
  )
}
