import { groupBy } from 'underscore'
import { formatDistanceToNowStrict, format, endOfDay, differenceInCalendarDays } from 'date-fns'
import { TickType } from '../../js/types'

const Stats: React.FC<{ tickList: TickType[] }> = ({ tickList }) => {
  const sortedList = tickList
  const total = tickList.length
  const totalTime = formatDistanceToNowStrict(sortedList[0].dateClimbed)

  const dayMap = groupBy(sortedList, getEndOfDay)
  const climbingDays = Object.keys(dayMap).length

  const longestStreak = calculateLongestStreak(sortedList)
  return (
    <div className='stats stats-vertical lg:stats-horizontal shadow my-12 mx-4 lg:mx-16'>

      <div className='stat place-items-center'>
        <div className='stat-title'>Total</div>
        <div className='stat-value'>{total}</div>
        <div className='stat-desc'>sends</div>

      </div>

      <div className='stat place-items-center'>
        <div className='stat-title'>Time</div>
        <div className='stat-value'>{totalTime}</div>
        <div className='stat-desc'>since {format(sortedList[0].dateClimbed, 'MMMM dd, yyyy')} </div>
      </div>

      <div className='stat place-items-center'>
        <div className='stat-title'>Climbing days</div>
        <div className='stat-value'>{climbingDays}</div>
        <div className='stat-desc'>&nbsp;</div>
      </div>

      <div className='stat place-items-center'>
        <div className='stat-title'>Longest streak</div>
        <div className='stat-value'>{longestStreak}</div>
        <div className='stat-desc'>consecutive days</div>
      </div>
    </div>
  )
}

export default Stats

const getEndOfDay = (entry: TickType): number => endOfDay(entry.dateClimbed).getTime()

export const calculateLongestStreak = (sortedList: TickType[]): number | null => {
  if (sortedList.length === 0) return null
  const climbingDays = Array.from(new Set(sortedList.map(getEndOfDay)))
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
