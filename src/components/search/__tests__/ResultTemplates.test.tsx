import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchByNameTemplate } from '../ResultTemplates'

jest.mock('../../ui/RouteCard', () => ({
  __esModule: true,
  default: ({ routeName }: { routeName: string }) => routeName
}))

describe('SearchByNameTemplate', () => {
  it('renders group headers, climb cards and navigates on click', async () => {
    const user = userEvent.setup()
    const router = { push: jest.fn() }
    const hits = [
      {
        document: {
          id: 'climb-1',
          climbName: 'Red Rock Route',
          climbUUID: 'climb-uuid-1',
          fa: 'First Ascent',
          disciplines: { sport: true },
          grade: '5.10a',
          safety: 'PG',
          areaNames: ['USA', 'California']
        }
      }
    ]

    render(
      <SearchByNameTemplate
        groupKey={['sport', 'trad']}
        hits={hits}
        router={router as any}
      />
    )

    expect(screen.getByText('sport')).toBeInTheDocument()
    expect(screen.getByText('trad')).toBeInTheDocument()
    expect(screen.getByText('Red Rock Route')).toBeInTheDocument()

    await user.click(screen.getByText('Red Rock Route'))

    expect(router.push).toHaveBeenCalledWith('/climb/climb-uuid-1')
  })
})
