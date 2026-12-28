import { useTranslations } from 'next-intl'
import type { JSX } from 'react'
export default function Loading (): JSX.Element {
  const t = useTranslations()
  return <p>{t('Common.loading')}</p>
}
