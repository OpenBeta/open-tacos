import { english } from '@/tests/translator'
import { uuidValidation, conjoinedStringToArray } from '../utils'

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

  describe('uuidValidation', () => {
    it('validates comma-separated UUID strings', () => {
      expect(uuidValidation(english).validate(`${VALID_UUID}, ${SECOND_UUID}`)).toBe(true)
      expect(uuidValidation(english).validate('')).toBe(true)
    })

    it('returns an error message when any UUID is invalid', () => {
      expect(uuidValidation(english).validate('not-a-uuid')).toEqual(
        'Expected comma-separated MUUID hex strings eg. 49017dad-7baf-5fde-8078-f3a4b1230bbb, 88352d11-eb85-5fde-8078-889bb1230b11...'
      )
      expect(uuidValidation(english).validate(`${VALID_UUID}, nope`)).toEqual(expect.any(String))
    })
  })
})
