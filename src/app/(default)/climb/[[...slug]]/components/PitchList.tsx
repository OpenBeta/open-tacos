import RouteTypeChips from '@/components/ui/RouteTypeChips'
import { WikiMarkdown } from '@/components/ui/WikiMarkdown'
import Grade from '@/js/grades/Grade'
import { AreaType, Climb } from '@/js/types'
import { getDisciplineList } from '@/js/utils'

type PitchListProps = Pick<Climb, 'pitches'> & Pick<AreaType, 'gradeContext'>

export const PitchList: React.FC<PitchListProps> = ({ pitches, gradeContext }) => {
  const rows = pitches?.filter(pitch => pitch != null) ?? []
  if (rows.length < 2) return null

  rows.sort((a, b) => a.pitchNumber - b.pitchNumber)
  return (
    <section className='mt-8' aria-labelledby='pitches-heading'>
      <h3 id='pitches-heading'>Pitches</h3>
      <ol className='divide-y divide-base-300'>
        {rows.map(({ id, pitchNumber, grades, type, length, boltsCount, description }) => {
          const disciplines = getDisciplineList(type ?? {})
          const grade = new Grade(gradeContext, grades ?? {}, type ?? {}, false).toString()
          return (
            <li key={id} className='space-y-2 py-4'>
              <div className='flex flex-wrap items-center gap-2'>
                <h4 className='font-semibold'>Pitch {pitchNumber}</h4>
                {grade != null && grade.trim() !== '' && <span className='font-medium'>{grade}</span>}
                {disciplines.length > 0 && <RouteTypeChips types={disciplines} />}
                {length != null && length > 0 && <span>{length}m</span>}
                {boltsCount != null && boltsCount >= 0 && <span>{boltsCount} {boltsCount === 1 ? 'bolt' : 'bolts'}</span>}
              </div>
              {description != null && description.trim() !== '' && <WikiMarkdown>{description}</WikiMarkdown>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
