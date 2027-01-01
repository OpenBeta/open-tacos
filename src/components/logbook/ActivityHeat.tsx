import { useState, useMemo, type JSX } from 'react'
import { XAxis, YAxis, ZAxis, Tooltip, ScatterChart, Scatter } from 'recharts'
import { groupBy } from 'underscore'
import { format, eachYearOfInterval, eachWeekOfInterval, addDays, startOfDay } from 'date-fns'
import classNames from 'classnames'

import { ChartsSectionProps } from './ChartsSection'
import { isDatedTick, sortTicksByDateAsc, type DatedTick } from '../../js/tickDate'
import { ScatterPointItem } from 'recharts/types/cartesian/Scatter'

interface DataProps {
  /**
   * First Monday of the month
   */
  x: number
  /**
   * Day of the week
   */
  y: string
  /**
   * Number of climbs/sends
   */
  z: number
  /**
   * Actual timestamp (x + y)
   */
  ts: number
}

/**
 * Recharts doesn't export/define all of its types so
 * we come up this this hack.
 */
type ScatterPointProps = Pick<DataProps, 'z'> & ScatterPointItem & {
  cx: number
  cy: number
  xAxis: {
    bandSize: number
  }
  yAxis: {
    bandSize: number
  }
}

/**
 * Show a year of activities in a calendar-like grid.
 */
const ActivityHeat: React.FC<ChartsSectionProps> = ({ tickList }) => {
  if (tickList == null || tickList.length === 0) return null

  const datedList = sortTicksByDateAsc(tickList).filter(isDatedTick)
  if (datedList.length === 0) return null

  const years = eachYearOfInterval({
    start: new Date(datedList[0].dateClimbed),
    end: new Date(datedList[datedList.length - 1].dateClimbed)
  })

  const [currentYear, setYear] = useState(years[years.length - 1].getFullYear())

  const aggByYear = useMemo(() => {
    return groupBy(datedList, getYearFromTick)
  }, [datedList])

  const data = getActivityData(datedList, currentYear)

  const renderSquare = (props: unknown): JSX.Element => {
    const { cx, cy, xAxis, yAxis, z } = props as ScatterPointProps

    // Guard against undefined xAxis/yAxis - use fallback values
    const bandSizeX = xAxis?.bandSize ?? 20
    const bandSizeY = yAxis?.bandSize ?? 20

    return (
      <rect
        x={cx - bandSizeX / 2 + 2}
        y={cy - bandSizeY / 2 + 2}
        width={bandSizeX - 4}
        height={bandSizeY - 4}
        fill={intensityFn(z)}
        fillOpacity={1}
        rx='3'
        stroke='rgb(157 23 77)'
        strokeWidth={z > 0 ? 0.25 : 0}
      />
    )
  }

  const renderToolTip = ({ active, payload }: any): JSX.Element | null => {
    if (active === true && payload != null && payload.length > 0) {
      const dateStr = format(payload[0].payload.ts, 'PPPP')
      const count = payload?.[2]?.value ?? 0
      const unit = count === 1 ? 'climb' : 'climbs'
      return (
        <div className='bg-info px-4 py-2 rounded-btn text-sm'>
          {count > 0 ? count : 'No '} {unit} on {dateStr}
        </div>
      )
    }
    return null
  }

  return (
    <div className='xl:mx-auto xl:max-w-screen-lg'>
      <h3 className='ml-4 md:ml-16 py-4'>
        Activity
      </h3>
      <div className='ml-4 md:ml-16 flex flex-wrap gap-x-4 gap-y-2 py-4'>
        {years.reverse().map(date => {
          const year = date.getFullYear()
          const count = aggByYear[year]?.length ?? 0
          return (
            <button
              key={year}
              className={
                classNames(
                  'btn btn-sm', year === currentYear ? 'btn-solid' : 'btn-ghost',
                  count > 0 ? '' : 'text-base-content/50'
                )
              }
              onClick={() => setYear(year)}
            >{year}
            </button>
          )
        })}
      </div>
      <div className=''>
        <div className='pr-4 lg:pr-0 py-4 max-w-screen-lg mx-auto overflow-x-auto'>
          <ScatterChart margin={{ left: 0, top: 0 }} height={160} width={1000}>
            <XAxis
              type='category'
              allowDuplicatedCategory={false}
              dataKey='x'
              tick={{ fontSize: '14' }}
              tickFormatter={tickFormatScoreToYdsVscale}
              axisLine={false}
              tickLine={false}
              interval={0}
            />

            <YAxis
              type='category'
              dataKey='y'
              allowDuplicatedCategory={false}
              tick={{ fontSize: '12' }}
              domain={DAYS_OF_WEEK}
              axisLine={false}
              tickLine={false}
              reversed
              interval='preserveStartEnd'
            />

            <ZAxis dataKey='z' />
            <Tooltip content={renderToolTip} cursor />
            <Scatter data={data} shape={renderSquare} />
          </ScatterChart>
        </div>
      </div>
    </div>
  )
}

export default ActivityHeat

const getYearFromTick = (tick: DatedTick): number => new Date(tick.dateClimbed).getFullYear()

const getDayFromTick = (tick: DatedTick): number => startOfDay(tick.dateClimbed).getTime()

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/**
 * Count the ticks of every day in the weeks of a year. The first and last week can include
 * days of the previous and next year.
 */
export const getActivityData = (tickList: DatedTick[], year: number): DataProps[] => {
  const ticksByDay = groupBy(tickList, getDayFromTick)

  const weeks = eachWeekOfInterval({
    start: new Date(year, 0, 1),
    end: new Date(year, 11, 31)
  }, { weekStartsOn: 1 })

  return weeks.flatMap(week => DAYS_OF_WEEK.map((dayOfWeek, index) => {
    const day = addDays(week, index).getTime()
    return {
      x: week.getTime(),
      y: dayOfWeek,
      z: ticksByDay[day]?.length ?? 0,
      ts: day
    }
  }))
}

export const tickFormatScoreToYdsVscale = (value: string): string => {
  if (value == null) return ''
  const d = new Date(value)

  const dayOfMonth = d.getDate()
  const dayOfWeek = d.getDay()

  // Only show tick (date) on the first week of the month.
  // This check determines whether date is the first week.
  if (dayOfMonth <= 7 && dayOfWeek === 1) return format(d, 'MMM')
  return ''
}

const INTENSITY_GRADIENTS = [
  'rgb(241 245 249)',
  'rgb(249 168 212)',
  'rgb(249 168 212)',
  'rgb(244 114 182)',
  'rgb(236 72 153)',
  'rgb(219 39 119)',
  'rgb(190 24 93)',
  'rgb(157 23 77)'
]

const intensityFn = (count: number): string => {
  if (count < 7) {
    return INTENSITY_GRADIENTS[count]
  }
  return INTENSITY_GRADIENTS[INTENSITY_GRADIENTS.length - 1]
}
