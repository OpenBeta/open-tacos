import { useLocale, useTranslations } from 'next-intl'
import { isValidTickDate } from '@/js/tickDate'

// Style and attempt names are stored in the API. Only translate their display labels.
export function useTickLabel (): (name: string) => string {
  const t = useTranslations()
  const labels: Record<string, string> = {
    Lead: t('Ticks.Lead'),
    Follow: t('Ticks.Follow'),
    TR: t('Ticks.TR'),
    Solo: t('Ticks.Solo'),
    Boulder: t('Ticks.Boulder'),
    Aid: t('Ticks.Aid'),
    Onsight: t('Ticks.Onsight'),
    Flash: t('Ticks.Flash'),
    Redpoint: t('Ticks.Redpoint'),
    Pinkpoint: t('Ticks.Pinkpoint'),
    Send: t('Ticks.Send'),
    Attempt: t('Ticks.Attempt'),
    Frenchfree: t('Ticks.Frenchfree'),
    Repeat: t('Ticks.Repeat')
  }
  return name => Object.hasOwn(labels, name) ? labels[name] : name
}

export function useTickDate (): (value: number | null | undefined) => string {
  const t = useTranslations()
  const locale = useLocale()
  return value => isValidTickDate(value) ? new Date(value).toLocaleDateString(locale) : t('Logbook.noDate')
}
