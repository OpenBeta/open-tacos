'use client'
import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { useEffect, useState, FC, type JSX } from 'react'
import { Link } from '@/i18n/navigation'
import { AuthorMetadata } from '../../js/types'
import { useDateLocale } from '@/i18n/useDateLocale'
import { getUploadDateSummary } from '../../js/utils'
import { Plant, PersonArmsSpread } from '@phosphor-icons/react/dist/ssr'

interface DisplayProps {
  updatedAtStr: string
  createdAtStr: string
  updatedByUser?: string
  createdByUser?: string
}
/**
 * Show created by and edit by.
 */
export const ArticleLastUpdate: FC<AuthorMetadata> = ({ updatedAt, updatedByUser, createdAt, createdByUser }) => {
  const locale = useDateLocale()
  const t = useTranslations()
  const [values, setValues] = useState<DisplayProps>({
    updatedAtStr: '',
    createdAtStr: ''
  })

  /**
   * Since an area/climb page is generated server-side
   * useEffect is used to show updated timestamps each
   * time the browser displays the page.
   */
  useEffect(() => {
    setValues(prev => ({
      ...prev,
      updatedAtStr: updatedAt != null ? getUploadDateSummary(updatedAt, locale) : '',
      createdAtStr: createdAt != null ? getUploadDateSummary(createdAt, locale) : ''
    }))
  }, [locale, createdAt, updatedAt])

  const { updatedAtStr, createdAtStr } = values
  return (
    <div className='flex flex-col gap-3 py-3 text-base-300 text-xs'>
      {createdAt != null &&
        <div className='flex items-center gap-2'>
          <Plant size={20} />
          <span>
            <b>{t('Editor.created')}</b> {toUserProfile(t, createdByUser)}&nbsp;{createdAtStr}
          </span>
        </div>}
      {updatedAt != null &&
        <div className='flex items-center gap-2'>
          <PersonArmsSpread size={20} />
          <span>
            <b>{t('Editor.updated')}</b> {toUserProfile(t, updatedByUser)}&nbsp;{updatedAtStr}
          </span>
        </div>}
    </div>
  )
}

const toUserProfile = (t: Translator, uid?: string): JSX.Element | null => uid == null
  ? null
  : (
    <>
      <b>{t('Editor.by')}</b>{' '}
      <Link href={`/u/${uid}`} className='link-dotted'>{uid}</Link>
    </>
    )
