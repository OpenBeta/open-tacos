import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useSession } from 'next-auth/react'
import { Climb } from '../../../js/types'
import CragTable from '../cragTable'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

const mockedUseSession = useSession as jest.Mock

function makeClimb (id: string, name: string, yds: string, leftRightIndex: number): Climb {
  return {
    id,
    name,
    yds,
    fa: 'First Ascent',
    type: { sport: true },
    metadata: {
      climbId: id,
      leftRightIndex,
      left_right_index: `${leftRightIndex}`
    },
    content: { description: 'A classic route' }
  } as unknown as Climb
}

function renderedIds (container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('[data-href]'))
    .map(element => element.getAttribute('data-href') ?? '')
}

describe('CragTable', () => {
  beforeEach(() => {
    mockedUseSession.mockReturnValue({ data: null, status: 'unauthenticated' })
  })

  it('renders the title, disciplines and routes sorted left-to-right by default', () => {
    const climbs = [
      makeClimb('climb-b', 'Route B', '5.9', 2),
      makeClimb('climb-a', 'Route A', '5.12a', 1)
    ]

    const { container } = render(<CragTable title='Test Crag' climbs={climbs} />)

    expect(screen.getByRole('heading', { name: 'Test Crag' })).toBeInTheDocument()
    expect(screen.getByText('Route A')).toBeInTheDocument()
    expect(screen.getAllByText(/Discipline\(s\): sport/)).toHaveLength(2)
    expect(renderedIds(container)).toEqual(['/climb/climb-a', '/climb/climb-b'])
  })

  it('sorts routes by grade when the Grade sort button is clicked', async () => {
    const user = userEvent.setup()
    const climbs = [
      makeClimb('climb-b', 'Route B', '5.9', 2),
      makeClimb('climb-a', 'Route A', '5.12a', 1)
    ]

    const { container } = render(<CragTable climbs={climbs} />)
    expect(renderedIds(container)).toEqual(['/climb/climb-a', '/climb/climb-b'])

    await user.click(screen.getByRole('button', { name: 'Grade' }))

    await waitFor(() => {
      expect(renderedIds(container)).toEqual(['/climb/climb-b', '/climb/climb-a'])
    })
  })

  it('decodes HTML entities in route names', () => {
    render(<CragTable climbs={[makeClimb('climb-a', 'Route &amp; More', '5.10a', 1)]} />)

    expect(screen.getByText('Route & More')).toBeInTheDocument()
    expect(screen.queryByText('Route &amp; More')).not.toBeInTheDocument()
  })

  it('omits the heading when no title is provided', () => {
    render(<CragTable climbs={[makeClimb('climb-a', 'Route A', '5.10a', 1)]} />)

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
