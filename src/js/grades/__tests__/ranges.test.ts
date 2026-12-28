import { BOULDER_DEFS, YDS_DEFS } from '../rangeDefs'
import { genSliderMarks, rangeTransformer } from '../ranges'

describe('grade ranges', () => {
  it('transforms slider indexes into scores and labels', () => {
    expect(rangeTransformer([2, 4], YDS_DEFS)).toEqual({
      scores: [YDS_DEFS[2].score, YDS_DEFS[4].score],
      labels: ['5.0', '5.6']
    })
  })

  it('generates sparse marks for freeRange without mutating source defs', () => {
    const originalLabel = YDS_DEFS[0].label

    const marks = genSliderMarks(YDS_DEFS, 'freeRange')

    expect(marks[0].label).toBe('3rd')
    expect(marks[1].label).toBe('')
    expect(marks[2].label).toBe('')
    expect(marks[3].label).toBe('5.5')
    expect(marks[6].label).toBe('5.8')
    expect(YDS_DEFS[0].label).toBe(originalLabel)
  })

  it('generates sparse marks for boulderRange', () => {
    const marks = genSliderMarks(BOULDER_DEFS, 'boulderRange')

    expect(marks[0].label).toBe('V-Easy')
    expect(marks[1].label).toBe('')
    expect(marks[2].label).toBe('V1')
    expect(marks[4].label).toBe('V3')
    expect(marks[14].label).toBe('V13+')
    expect(BOULDER_DEFS[0].label).toBe('V-easy')
  })

  it('leaves all labels intact for unknown range types', () => {
    const marks = genSliderMarks(YDS_DEFS, 'unsupported')

    expect(marks[0].label).toBe('3rd class')
    expect(marks[1].label).toBe('4th class')
    expect(marks[13].label).toBe('5.15')
  })
})
