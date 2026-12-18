import { validate as isUuid } from 'uuid'
import { indexBy } from 'underscore'

import { csvToClimb, UNKNOWN_CLIMB_UUID_ERROR } from '../onChange'
import { EditableClimbType } from '../../crag/cragSummary'
import { GradeContexts, GradeHelper } from '../../../js/grades/Grade'

describe('csvToClimb UUID validation', () => {
  const existingUuid = '68003e52-4c6c-4051-bd3e-349dbebc3205'
  const foreignUuid = '8c1d30ab-260a-4e85-843c-bfc16455afec'

  const existingClimbs: EditableClimbType[] = [
    {
      id: existingUuid,
      climbId: existingUuid,
      name: 'Apple',
      gradeStr: '8b',
      leftRightIndex: 0,
      disciplines: { sport: true }
    }
  ]

  const defaultClimbDict = indexBy<EditableClimbType[]>(existingClimbs, 'climbId')
  const gradeHelper = new GradeHelper(GradeContexts.FR, false)

  test('accepts an existing UUID belonging to the current crag', () => {
    const result = csvToClimb(
      [existingUuid, 'Apple Updated', '8c', 'S'],
      0,
      defaultClimbDict,
      gradeHelper
    )

    expect(result).not.toBeNull()
    expect(result?.climbId).toBe(existingUuid)
    expect(result?.isNew).toBe(false)
    expect(result?.errors?.uuid).toBeUndefined()
    expect(result?.errors?.gradeStr).toBeUndefined()
    expect(result?.errors?.disciplines).toBeUndefined()
  })

  test('rejects an unknown valid-format UUID and generates a new UUID', () => {
    const result = csvToClimb(
      [foreignUuid, 'Copied Climb', '6a', 'S'],
      0,
      defaultClimbDict,
      gradeHelper
    )

    expect(result).not.toBeNull()
    expect(result?.climbId).not.toBe(foreignUuid)
    expect(isUuid(result?.climbId ?? '')).toBe(true)
    expect(result?.isNew).toBe(true)
    expect(result?.name).toBe('Copied Climb')
    expect(result?.errors?.uuid).toBe(UNKNOWN_CLIMB_UUID_ERROR)
  })

  test('handles a single-token unknown UUID safely without reusing it', () => {
    const result = csvToClimb(
      [foreignUuid],
      0,
      defaultClimbDict,
      gradeHelper
    )

    expect(result).not.toBeNull()
    expect(result?.climbId).not.toBe(foreignUuid)
    expect(isUuid(result?.climbId ?? '')).toBe(true)
    expect(result?.isNew).toBe(true)
    expect(result?.errors?.uuid).toBe(UNKNOWN_CLIMB_UUID_ERROR)
  })

  test('preserves existing single-token known UUID behavior', () => {
    const result = csvToClimb(
      [existingUuid],
      0,
      defaultClimbDict,
      gradeHelper
    )

    expect(result).not.toBeNull()
    expect(result?.climbId).toBe(existingUuid)
    expect(result?.isNew).toBe(false)
    expect(result?.gradeStr).toBe('8b')
    expect(result?.disciplines).toEqual({ sport: true })
    expect(result?.errors?.uuid).toBeUndefined()
  })

  test('continues creating a new climb when no UUID is provided', () => {
    const result = csvToClimb(
      ['Brand New Route', '6b', 'T'],
      1,
      defaultClimbDict,
      gradeHelper
    )

    expect(result).not.toBeNull()
    expect(isUuid(result?.climbId ?? '')).toBe(true)
    expect(result?.isNew).toBe(true)
    expect(result?.name).toBe('Brand New Route')
    expect(result?.errors?.uuid).toBeUndefined()
    expect(result?.errors?.gradeStr).toBeUndefined()
    expect(result?.errors?.disciplines).toBeUndefined()
  })
})
