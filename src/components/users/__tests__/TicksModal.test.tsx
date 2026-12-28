import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import TicksModal from '../TicksModal'

jest.mock('../TickCard', () => ({
  __esModule: true,
  default: ({ tickId }: any) => <div data-testid='tick-card'>{tickId}</div>
}))

const ticks = [
  { _id: 'tick-1', dateClimbed: 1700000000000, notes: 'One', style: 'Lead', attemptType: 'Send' },
  { _id: 'tick-2', dateClimbed: 1700000000001, notes: 'Two', style: 'TR', attemptType: 'Send' }
] as any

describe('TicksModal', () => {
  it('renders ticks and wires close/add-another actions', async () => {
    const user = userEvent.setup()
    const setOpen = jest.fn()
    const setOpenForm = jest.fn()
    const setTicks = jest.fn()

    render(
      <TicksModal
        open
        setOpen={setOpen}
        setTicks={setTicks}
        setOpenForm={setOpenForm}
        climbName='Test Climb'
        ticks={ticks}
      />
    )

    expect(screen.getByText('Ticks for Test Climb')).toBeInTheDocument()
    expect(screen.getAllByTestId('tick-card')).toHaveLength(2)
    expect(screen.getByText('tick-1')).toBeInTheDocument()
    expect(screen.getByText('tick-2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add another tick' }))
    expect(setOpen).toHaveBeenCalledWith(false)
    expect(setOpenForm).toHaveBeenCalledWith(true)

    setOpen.mockClear()
    await user.click(screen.getByRole('button', { name: 'Exit' }))
    expect(setOpen).toHaveBeenCalledWith(false)
  })
})
