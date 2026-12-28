import { useTranslations } from 'next-intl'
import React from 'react'
import SingleStat from './ui/SingleStat'
import BarPercent from './ui/BarPercent'
import { computeClimbingPercentsAndColors } from '../js/utils'

function AreaStatistics ({ climbs }) {
  const t = useTranslations()
  const totalClimbsInArea = climbs.length

  // If there are no climbs in an area do not render the stats
  if (totalClimbsInArea === 0) return null

  const { percents, colors } = computeClimbingPercentsAndColors(climbs)
  return (
    <table className='table-auto mx-auto mt-8'>
      <tbody>
        <tr>
          <td className='px-3.5'>
            <SingleStat
              number={totalClimbsInArea}
              className='w-min'
            />
          </td>
          <td className='px-3.5 w-48'>
            <BarPercent percents={percents} colors={colors} />
          </td>
        </tr>
      </tbody>
      <tfoot className='text-xs text-center text-gray-500'>
        <tr>
          <th>{t('Common.climbs')}</th>
          <th>{t('Common.type')}</th>
        </tr>
      </tfoot>
    </table>
  )
}

export default AreaStatistics
