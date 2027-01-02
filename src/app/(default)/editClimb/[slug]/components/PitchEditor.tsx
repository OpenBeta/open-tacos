'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { GradeScales, getScale } from '@openbeta/sandbag'
import { Climb, Pitch } from '@/js/types'
import { PitchInput } from '@/js/graphql/gql/contribs'
import useUpdateClimbsCmd from '@/js/hooks/useUpdateClimbsCmd'

const disciplines = ['trad', 'sport', 'tr', 'aid', 'alpine', 'ice', 'mixed', 'snow', 'deepwatersolo', 'bouldering'] as const
const scales = Object.values(GradeScales)
const gradeKey = (scale: string): string => scale === 'brazilian_crux' ? 'brazilianCrux' : scale
const inputClass = 'input input-bordered block w-full'

function toInput (pitch: Pitch): PitchInput {
  const grades = Object.fromEntries(scales.flatMap(scale => {
    const value = pitch.grades?.[scale]
    return value == null ? [] : [[gradeKey(scale), value]]
  }))
  return {
    id: pitch.id,
    pitchNumber: pitch.pitchNumber,
    grades,
    disciplines: Object.fromEntries(disciplines.filter(d => pitch.type?.[d] === true).map(d => [d, true])),
    length: pitch.length,
    boltsCount: pitch.boltsCount,
    description: pitch.description
  }
}

interface Props { climbId: string, parentId: string, pitches: Climb['pitches'] }

export function PitchEditor ({ climbId, parentId, pitches }: Props): React.JSX.Element {
  const { data } = useSession({ required: true })
  const router = useRouter()
  const [rows, setRows] = useState(() => (pitches ?? []).filter((p): p is Pitch => p != null)
    .map(toInput).sort((a, b) => a.pitchNumber - b.pitchNumber))
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const { updateClimbCmd } = useUpdateClimbsCmd({
    parentId,
    accessToken: data?.accessToken as string,
    onUpdateCompleted: () => {
      setDirty(false)
      router.refresh()
    }
  })

  function change (next: PitchInput[]): void {
    setRows(next)
    setDirty(true)
    setError('')
  }

  function move (from: number, to: number): void {
    const next = [...rows]
    next.splice(to, 0, ...next.splice(from, 1))
    change(next.map((pitch, i) => ({ ...pitch, pitchNumber: i + 1 })))
  }

  async function save (): Promise<void> {
    if (new Set(rows.map(p => p.pitchNumber)).size !== rows.length) {
      setError('Each pitch needs a different number.')
      return
    }
    for (const row of rows) {
      for (const scale of scales) {
        const grade = row.grades?.[gradeKey(scale)]
        if (grade != null && getScale(scale)?.isType(grade) === false) {
          setError(`Check the ${scale} grade on pitch ${row.pitchNumber}.`)
          return
        }
      }
    }
    setSaving(true)
    try {
      const ordered = [...rows].sort((a, b) => a.pitchNumber - b.pitchNumber)
      await updateClimbCmd({ parentId, changes: [{ id: climbId, pitches: ordered }] })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={e => { e.preventDefault(); void save() }}>
      <h3>Pitches</h3>
      <fieldset disabled={saving} className='space-y-4'>
        {rows.map((row, i) => {
          const patch = (fields: Partial<PitchInput>): void => change(rows.map(p => p === row ? { ...p, ...fields } : p))
          const gradeKeys = Object.keys(row.grades ?? {})
          if (gradeKeys.length === 0) gradeKeys.push('yds')
          return (
            <fieldset key={row.id ?? i} className='p-3 border rounded space-y-3'>
              <legend>Pitch {i + 1}</legend>
              <div className='grid gap-2 sm:grid-cols-3'>
                <label>Pitch number
                  <input className={inputClass} type='number' min={1} max={2147483647} required value={row.pitchNumber === 0 ? '' : row.pitchNumber} onChange={e => patch({ pitchNumber: Number(e.target.value) })} />
                </label>
                {(['length', 'boltsCount'] as const).map(key => (
                  <label key={key}>{key === 'length' ? 'Length (m)' : 'Bolts'}
                    <input className={inputClass} type='number' min={key === 'length' ? 1 : 0} max={2147483647} value={row[key] ?? ''} onChange={e => patch({ [key]: e.target.value === '' ? null : Number(e.target.value) })} />
                  </label>
                ))}
              </div>
              <div className='flex flex-wrap gap-3'>
                {disciplines.map(d => (
                  <label key={d}>
                    <input type='checkbox' checked={row.disciplines?.[d] === true} onChange={e => patch({ disciplines: { ...row.disciplines, [d]: e.target.checked } })} /> {d}
                  </label>
                ))}
              </div>
              {gradeKeys.map(key => (
                <label key={key} className='block'>Grade ({key})
                  <input className={inputClass} value={row.grades?.[key] ?? ''} onChange={e => patch({ grades: { ...row.grades, [key]: e.target.value === '' ? null : e.target.value } })} />
                </label>
              ))}
              <select
                aria-label='Add grade scale'
                className='select select-bordered'
                value=''
                onChange={e => patch({ grades: { ...row.grades, [e.target.value]: null } })}
              >
                <option disabled value=''>Add grade scale</option>
                {scales.map(gradeKey).filter(key => !gradeKeys.includes(key)).map(key => <option key={key}>{key}</option>)}
              </select>
              <label className='block'>Description
                <textarea className='textarea textarea-bordered block w-full' value={row.description ?? ''} onChange={e => patch({ description: e.target.value })} />
              </label>
              <div className='flex gap-2'>
                <button className='btn btn-sm' type='button' disabled={i === 0} onClick={() => move(i, i - 1)}>Move up</button>
                <button className='btn btn-sm' type='button' disabled={i === rows.length - 1} onClick={() => move(i, i + 1)}>Move down</button>
                <button className='btn btn-sm' type='button' onClick={() => change(rows.filter(p => p !== row))}>Remove</button>
              </div>
            </fieldset>
          )
        })}
        {error !== '' && <p role='alert'>{error}</p>}
        <button className='btn' type='button' onClick={() => change([...rows, { pitchNumber: Math.max(0, ...rows.map(p => p.pitchNumber)) + 1 }])}>Add pitch</button>
        <button className='btn btn-primary ml-2' disabled={!dirty} type='submit'>Save pitches</button>
      </fieldset>
    </form>
  )
}
