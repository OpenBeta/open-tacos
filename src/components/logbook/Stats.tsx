import { useDateLocale } from '@/i18n/useDateLocale'
import { useTranslations } from 'next-intl'
import { groupBy } from 'underscore'
import { formatDistanceToNowStrict, format, endOfDay, differenceInCalendarDays } from 'date-fns'
import { TickType } from '../../js/types'
import { isDatedTick, sortTicksByDateAsc, type DatedTick } from '../../js/tickDate'

const Stats: React.FC<{ tickList: TickType[] }> = ({ tickList }) => {
  const locale = useDateLocale()
  const t = useTranslations()
  const datedList = sortTicksByDateAsc(tickList).filter(isDatedTick)
  const total = tickList.length
  const earliestDate = datedList[0]?.dateClimbed
  const totalTime = earliestDate != null ? formatDistanceToNowStrict(earliestDate, { locale }) : null

  const dayMap = groupBy(datedList, getEndOfDay)
  const climbingDays = Object.keys(dayMap).length

  const longestStreak = calculateLongestStreak(datedList)
  return (
    <div className='stats stats-vertical lg:stats-horizontal shadow my-12 mx-4 lg:mx-16'>

      <div className='stat place-items-center'>
        <div className='stat-title'>{t('Common.total')}</div>
        <div className='stat-value'>{total}</div>
        <div className='stat-desc'>{t('Logbook.sends')}</div>

      </div>

      <div className='stat place-items-center'>
        <div className='stat-title'>{t('Logbook.time')}</div>
        <div className='stat-value'>{totalTime ?? '—'}</div>
        <div className='stat-desc'>{earliestDate != null ? t('Logbook.since', { date: format(earliestDate, locale == null ? 'MMMM dd, yyyy' : 'PPP', { locale }) }) : '\u00A0'} </div>
      </div>

      <div className='stat place-items-center'>
        <div className='stat-title'>{t('Logbook.days')}</div>
        <div className='stat-value'>{climbingDays}</div>
        <div className='stat-desc'>&nbsp;</div>
      </div>

      <div className='stat place-items-center'>
        <div className='stat-title'>{t('Logbook.streak')}</div>
        <div className='stat-value'>{longestStreak}</div>
        <div className='stat-desc'>{t('Logbook.consecutive')}</div>
      </div>
    </div>
  )
}

export default Stats

const getEndOfDay = (entry: DatedTick): number => endOfDay(entry.dateClimbed).getTime()

export const calculateLongestStreak = (sortedList: TickType[]): number | null => {
  const datedList = sortedList.filter(isDatedTick)
  if (datedList.length === 0) return null
  const climbingDays = Array.from(new Set(datedList.map(getEndOfDay)))
    .sort((a, b) => a - b)
  let longestStreak = 1
  let currentStreak = 1
  for (let i = 1; i < climbingDays.length; i++) {
    if (differenceInCalendarDays(climbingDays[i], climbingDays[i - 1]) === 1) {
      currentStreak++
      longestStreak = Math.max(longestStreak, currentStreak)
    } else {
      currentStreak = 1
    }
  }
  return longestStreak
}
