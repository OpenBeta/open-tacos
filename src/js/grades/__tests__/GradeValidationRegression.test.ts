import { GradeContexts, GradeHelper } from '../Grade'

describe('GradeHelper.validate explicit discipline regression (#1503)', () => {
  it('validates explicit bouldering grades with the bouldering scale', () => {
    const boulderHelper = new GradeHelper(GradeContexts.US, true)
    expect(boulderHelper.validate('V3', 'bouldering')).toBeUndefined()
    expect(boulderHelper.validate('V3')).toBeUndefined()

    const routeHelper = new GradeHelper(GradeContexts.US, false)
    expect(routeHelper.validate('V3', 'bouldering')).toBeUndefined()
    expect(routeHelper.validate('5.10a', 'bouldering')).toBe('Invalid grade')
  })

  it('uses explicit sport, trad and tr disciplines when provided', () => {
    const helper = new GradeHelper(GradeContexts.US, true)
    expect(helper.validate('5.10a', 'sport')).toBeUndefined()
    expect(helper.validate('5.10a', 'trad')).toBeUndefined()
    expect(helper.validate('5.10a', 'tr')).toBeUndefined()
    expect(helper.validate('V3', 'sport')).toBe('Invalid grade')
  })
})
