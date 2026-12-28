import { useTranslations } from 'next-intl'

import { AreaType } from '../../js/types'
import { GradeScales, isVScale } from '@openbeta/sandbag'
import GradeGraph from './Graphs/GradeGraphs'
import { decodeHtmlEntities } from '../../js/utils'

import type { JSX } from 'react'

interface DrawerProps {
  areas: AreaType[]
  className?: string
}

const Drawer = ({ areas, className = '' }: DrawerProps): JSX.Element => {
  const t = useTranslations()
  const areaElem = areas.map(a => (
    <div key={a.metadata.areaId} className='pb-4'>
      {decodeHtmlEntities(a.areaName)}
      <div className='text-sm text-gray-600'>{t('Maps.climbCount', { count: a.totalClimbs })}</div>
      {/* <TypeBar /> */}
      <GradeGraph
        grades={a.aggregate.byGrade.filter(g => {
          return !isVScale(g.label) // eslint-disable-line 
        })} total={a.totalClimbs} bucketType={GradeScales.YDS}
      />
      <GradeGraph
        grades={a.aggregate.byGrade.filter((g): boolean => isVScale(g.label))} total={a.totalClimbs} bucketType={GradeScales.VSCALE}
      />
    </div>
  ))
  return (
    <div style={{ width: '250px', height: '400px' }} className={`overflow-hidden overscroll-y-contain overflow-y-scroll p-2 border-2 border-slate-200 border-r-0 ${className}`}>
      {areaElem}
      {areas.length === 0 &&
        <div>{t('Maps.hint')}</div>}
    </div>
  )
}
export default Drawer
