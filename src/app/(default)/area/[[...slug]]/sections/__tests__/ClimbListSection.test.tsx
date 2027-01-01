import { render, screen } from '@testing-library/react'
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

    expect(screen.getByRole('heading', { name: `${areaClimbs.length} Climbs` })).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('keeps the editor in left-to-right order without a dropdown', () => {
    render(<ClimbListSection area={makeArea(climbs)} editMode />)

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(rows()).toEqual(LEFT_TO_RIGHT)
  })
})

it('combines route filters with sorting and resets without renumbering routes', async () => {
  const user = userEvent.setup()
  const routes = [{ ...climbs[0], type: { trad: true } }, climbs[1], { ...climbs[2], pitches: [{}, {}] }]
  render(<ClimbListSection area={makeArea(routes)} />)
  const select = async (name: string, value: string): Promise<void> => await user.selectOptions(screen.getByLabelText(name), value)
  await select('Sort by', 'Name')
  await select('Discipline', 'sport')
  expect(rows()).toHaveLength(2)
  await select('Min grade', '5.10a')
  await select('Max grade', '5.10a')
  expect(rows()).toEqual([expect.stringMatching(/^2Apple/)])
  await select('Pitches', '1')
  expect(screen.getByRole('status')).toHaveTextContent('No matching climbs')
  await select('Pitches', '2+')
  expect(screen.getByRole('status')).toHaveTextContent('1 of 3 climbs')
  await user.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(rows()).toHaveLength(3)
  expect(rows()[0]).toMatch(/^2Apple/)
})

it('filters boulders by V grade without showing route controls', async () => {
  const area = makeArea(climbs.map((c, i) => ({ ...c, grades: { vscale: `V${i}` }, type: { bouldering: true } })))
  area.metadata.isBoulder = true
  render(<ClimbListSection area={area} />)
  expect(screen.queryByLabelText('Pitches')).toBeNull()
  expect(screen.queryByLabelText('Discipline')).toBeNull()
  await userEvent.setup().selectOptions(screen.getByLabelText('Min grade'), 'V2')
  expect(rows()).toEqual([expect.stringMatching(/^2Apple/)])
})
