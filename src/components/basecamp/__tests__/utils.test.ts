import { MUUID_VALIDATION, conjoinedStringToArray } from '../utils'

const VALID_UUID = '49017dad-7baf-5fde-8078-f3a4b1230bbb'
const SECOND_UUID = '88352d11-eb85-5fde-8078-889bb1230b11'

describe('basecamp utils', () => {
  describe('conjoinedStringToArray', () => {
    it('splits comma-separated values, trims whitespace and drops empty entries', () => {
      expect(conjoinedStringToArray(`${VALID_UUID}, ${SECOND_UUID}, ,`)).toEqual([
        VALID_UUID,
        SECOND_UUID
      ])
      expect(conjoinedStringToArray('')).toEqual([])
      expect(conjoinedStringToArray(', ,')).toEqual([])
    })
  })

  describe('MUUID_VALIDATION', () => {
    it('validates comma-separated UUID strings', () => {
      expect(MUUID_VALIDATION.validate(`${VALID_UUID}, ${SECOND_UUID}`)).toBe(true)
      expect(MUUID_VALIDATION.validate('')).toBe(true)
    })

    it('returns an error message when any UUID is invalid', () => {
      expect(MUUID_VALIDATION.validate('not-a-uuid')).toEqual(
        'Expected comma-separated MUUID hex strings eg. 49017dad-7baf-5fde-8078-f3a4b1230bbb, 88352d11-eb85-5fde-8078-889bb1230b11...'
      )
      expect(MUUID_VALIDATION.validate(`${VALID_UUID}, nope`)).toEqual(expect.any(String))
    })
  })
})
