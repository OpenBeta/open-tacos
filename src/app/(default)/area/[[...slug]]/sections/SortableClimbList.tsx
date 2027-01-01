'use client'
import { freeClimbing, getScoreForSort, GradeScales } from '@openbeta/sandbag'
import { useState } from 'react'
import { ClimbList } from '@/app/(default)/editArea/[slug]/general/components/climb/ClimbListForm'
import { GradeContexts } from '@/js/grades/Grade'
import { ClimbSortBy } from '@/js/grades/climbSort'
import { AreaMetadataType, ClimbDiscipline, ClimbType } from '@/js/types'

const boulderGrades = Array.from({ length: 18 }, (_, i) => `V${i}`)

export const SortableClimbList: React.FC<{ gradeContext: GradeContexts, climbs: ClimbType[], areaMetadata: AreaMetadataType }> = ({ gradeContext, climbs, areaMetadata }) => {
  const [sortBy, setSortBy] = useState<ClimbSortBy>('leftToRight')
  const [discipline, setDiscipline] = useState<ClimbDiscipline | ''>('')
  const [pitches, setPitches] = useState(0)
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const { isBoulder } = areaMetadata
  const scale = isBoulder ? GradeScales.VSCALE : GradeScales.YDS
  const grades = isBoulder ? boulderGrades : freeClimbing.clean.yds
  const lower = min === '' ? 0 : getScoreForSort(min, scale)
  const upper = max === '' ? Infinity : getScoreForSort(max, scale)
  const visible = climbs.filter(climb => {
    if (!isBoulder) {
      if (discipline !== '' && !climb.type[discipline]) return false
      const count = Math.max(1, climb.pitches?.filter(p => p != null).length ?? 0)
      if (pitches === 1 ? count !== 1 : count < pitches) return false
    }
    if (min === '' && max === '') return true
    const grade = climb.grades?.[scale]
    if (grade == null) return false
    try {
      const score = getScoreForSort(isBoulder ? grade.toUpperCase() : grade.toLowerCase(), scale)
      return score > 0 && score >= lower && score <= upper
    } catch {
      return false // Sandbag rejects out-of-range grades.
    }
  })

  function reset (): void {
    setDiscipline('')
    setPitches(0)
    setMin('')
    setMax('')
  }

  return (
    <>
      {climbs.length > 1 &&
        <div className='flex flex-wrap items-end gap-2 mb-4 text-sm'>
          {!isBoulder && (
            <>
              <label>Discipline
                <select className='select select-sm select-bordered block' value={discipline} onChange={e => setDiscipline(e.target.value as ClimbDiscipline | '')}>
                  <option value=''>All</option>
                  {['aid', 'sport', 'tr', 'trad'].map(d => <option key={d} value={d}>{d === 'tr' ? 'TR' : d}</option>)}
                </select>
              </label>
              <label>Pitches
                <select className='select select-sm select-bordered block' value={pitches} onChange={e => setPitches(Number(e.target.value))}>
                  <option value={0}>Any</option>
                  <option value={1}>1</option>
                  {[2, 3, 4, 5].map(n => <option key={n} value={n}>{n}+</option>)}
                </select>
              </label>
            </>
          )}
          {(['Min grade', 'Max grade'] as const).map(label => (
            <label key={label}>{label}
              <select
                className='select select-sm select-bordered block'
                value={label === 'Min grade' ? min : max}
                onChange={e => (label === 'Min grade' ? setMin : setMax)(e.target.value)}
              >
                <option value=''>Any</option>
                {grades.map(g => <option key={g}>{g}</option>)}
              </select>
            </label>
          ))}
          <label>
            Sort by
            <select
              className='select select-sm select-bordered block'
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ClimbSortBy)}
            >
              <option value='leftToRight'>Left to right</option>
              <option value='name'>Name</option>
              <option value='grade'>Grade</option>
            </select>
          </label>
          <button type='button' className='btn btn-sm' onClick={reset}>Reset filters</button>
          <span role='status'>{visible.length === 0 ? 'No matching climbs' : `${visible.length} of ${climbs.length} climbs`}</span>
        </div>}
      {(visible.length > 0 || climbs.length === 0) &&
        <ClimbList gradeContext={gradeContext} areaMetadata={areaMetadata} climbs={visible} allClimbs={climbs} editMode={false} sortBy={sortBy} />}
    </>
  )
}
