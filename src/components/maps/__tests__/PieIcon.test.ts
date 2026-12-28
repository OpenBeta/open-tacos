import {
  getSingleAreaIcon,
  getTypePieData,
  getTotal,
  getPieIcon
} from '../ui/PieIcon'
import { COLOR_PALETTE_1 } from '@/components/colors'

describe('maps/ui/PieIcon', () => {
  it('returns a single area icon svg', () => {
    expect(getSingleAreaIcon()).toContain('<svg')
    expect(getSingleAreaIcon()).toContain('circle cx="20" cy="20" r="20"')
  })

  it('sums aggregated type counts', () => {
    expect(getTotal([['sport', 3], ['trad', 4], ['boulder', 5]])).toBe(12)
    expect(getTotal([])).toBe(0)
  })

  it('groups counts by color and sorts slices by angle', () => {
    const result = getTypePieData([
      ['sport', 4],
      ['tr', 2],
      ['trad', 2],
      ['boulder', 1],
      ['unknown', 0]
    ])
    expect(result).toHaveLength(4)
    // sport + tr share a palette color and are combined
    expect(result[0][0]).toBe(COLOR_PALETTE_1[1])
    expect(result[0][1]).toBeCloseTo((6 / 9) * 2 * Math.PI)
  })

  it('uses fallback palette color for unknown labels', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    const result = getTypePieData([['mystery', 2]])
    expect(result[0][0]).toBe(COLOR_PALETTE_1[5])
    expect(warn).toHaveBeenCalledWith("Label: mystery doesn't have a color")
    warn.mockRestore()
  })

  it('renders arcs, labels and full-circle slices', () => {
    const half = getPieIcon({
      data: [[COLOR_PALETTE_1[0], Math.PI]],
      text: '5.10'
    })
    expect(half).toContain('<svg')
    expect(half).toContain('A 55 55 0 0 1')
    expect(half).toContain('5.10')

    const full = getPieIcon({
      data: [[COLOR_PALETTE_1[0], Math.PI * 2]],
      text: '100%'
    })
    expect(full).toContain('<circle cx="75" cy="75" r="55"')
    expect(full).toContain('100%')

    const large = getPieIcon({
      data: [[COLOR_PALETTE_1[1], Math.PI * 1.5]],
      text: 'Trad'
    })
    expect(large).toContain('A 55 55 0 1 1')
  })
})
