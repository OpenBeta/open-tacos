import { useTranslations } from 'next-intl'
import type { ClimbDiscipline } from '@/js/types'

export function useDisciplineLabel (): (type: ClimbDiscipline) => string {
  const t = useTranslations()
  const labels: Record<ClimbDiscipline, string> = {
    sport: t('Common.sport'),
    trad: t('Common.trad'),
    bouldering: t('Common.bouldering'),
    aid: t('Common.aid'),
    alpine: t('Common.alpine'),
    tr: t('Common.topRope'),
    mixed: t('Common.mixed'),
    ice: t('Common.ice'),
    snow: t('Common.snow'),
    deepwatersolo: t('Common.deepWaterSolo')
  }
  return type => labels[type]?.toLowerCase() ?? type
}
