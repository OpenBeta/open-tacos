import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { AreaType, Climb } from '../../../js/types'
import { GradeContexts, gradeContextToGradeScales } from '../../../js/grades/Grade'
import { NeighboringRoutesNav } from '../NeighboringRoute'

const ydsScale = gradeContextToGradeScales[GradeContexts.US]?.sport as string

const parentArea = {
  gradeContext: GradeContexts.US,
  metadata: { isBoulder: false }
} as unknown as AreaType

function makeClimb (id: string, name: string, sport = true): Climb {
  return {
    id,
    name,
    type: { sport, __typename: 'ClimbDiscipline' },
    grades: { [ydsScale]: '5.10a' }
  } as unknown as Climb
}

describe('NeighboringRoutesNav', () => {
  it('renders left/right sibling routes with friendly urls and grades', () => {
    const left = makeClimb('climb-left', 'Left Route')
    const right = makeClimb('climb-right', 'Right Route', false)

    render(<NeighboringRoutesNav climbs={[left, right]} parentArea={parentArea} />)

    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', '/climb/climb-left/left-route')
    expect(links[0]).toHaveTextContent('<')
    expect(links[0]).toHaveTextContent('Left Route')
    expect(links[0]).toHaveTextContent('5.10a')
    expect(links[1]).toHaveAttribute('href', '/climb/climb-right/right-route')
    expect(links[1]).toHaveTextContent('>')
    expect(links[1]).toHaveTextContent('Right Route')
  })

  it('skips null climbs and aligns right when there is no left sibling', () => {
    const right = makeClimb('climb-right', 'Right Route')

    const { container } = render(
      <NeighboringRoutesNav climbs={[null, right]} parentArea={parentArea} />
    )

    expect(container.firstChild).toHaveClass('justify-end')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})
