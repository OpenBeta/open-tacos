import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { ClimbListSection } from '../ClimbListSection'

jest.mock('../../../../editArea/[slug]/manageClimbs/components/ClimbListMiniToolbar', () => ({
  ClimbListMiniToolbar: () => null
}))

function makeClimb (name: string, yds: string, leftRightIndex: number): any {
  return { id: name, name, grades: { yds }, type: { sport: true }, metadata: { leftRightIndex } }
}

const climbs = [
  makeClimb('Crimson', '5.9', 2),
  makeClimb('Banana', '5.11a', 0),
  makeClimb('Apple', '5.10a', 1)
]

function makeArea (areaClimbs: any[]): any {
  return {
    uuid: 'area-1',
    gradeContext: 'US',
    climbs: areaClimbs,
    metadata: { areaId: 'area-1', leaf: true, isBoulder: false }
  }
}

/** Each row's text, starting with the number in the circle */
const rows = (): Array<string | null> => screen.getAllByRole('listitem').map(item => item.textContent)

const LEFT_TO_RIGHT = [
  expect.stringMatching(/^1Banana/),
  expect.stringMatching(/^2Apple/),
  expect.stringMatching(/^3Crimson/)
]

describe('ClimbListSection sorting', () => {
  it('translates sort controls and preserves route names, grades and the order value', () => {
    render(<ClimbListSection area={makeArea(climbs)} />, 'es')
    const sort = screen.getByRole('combobox', { name: 'Ordenar por' })
    expect(sort).toHaveDisplayValue('De izquierda a derecha')
    expect(sort).toHaveValue('leftToRight')
    expect(rows()).toEqual(LEFT_TO_RIGHT)
    expect(screen.getByText('5.11a')).toBeInTheDocument()
  })

  it('defaults to left-to-right order', () => {
    render(<ClimbListSection area={makeArea(climbs)} />)

    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveDisplayValue('Left to right')
    expect(rows()).toEqual(LEFT_TO_RIGHT)
  })

  it('sorts by name and grade, keeps the left-to-right numbers, and can switch back', async () => {
    const user = userEvent.setup()
    render(<ClimbListSection area={makeArea(climbs)} />)
    const select = screen.getByRole('combobox', { name: 'Sort by' })

    await user.selectOptions(select, 'Name')
    expect(rows()).toEqual([
      expect.stringMatching(/^2Apple/),
      expect.stringMatching(/^1Banana/),
      expect.stringMatching(/^3Crimson/)
    ])

    await user.selectOptions(select, 'Grade')
    expect(rows()).toEqual([
      expect.stringMatching(/^3Crimson.*5\.9/),
      expect.stringMatching(/^2Apple.*5\.10a/),
      expect.stringMatching(/^1Banana.*5\.11a/)
    ])

    await user.selectOptions(select, 'Left to right')
    expect(rows()).toEqual(LEFT_TO_RIGHT)
  })

  it.each([
    ['no climbs', []],
    ['one climb', climbs.slice(0, 1)]
  ])('hides the dropdown when there is/are %s', (_, areaClimbs) => {
    render(<ClimbListSection area={makeArea(areaClimbs)} />)

    expect(screen.getByRole('heading', { name: areaClimbs.length === 0 ? 'No Climbs' : '1 Climb' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('keeps the editor in left-to-right order without a dropdown', () => {
    render(<ClimbListSection area={makeArea(climbs)} editMode />)

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(rows()).toEqual(LEFT_TO_RIGHT)
  })
})
