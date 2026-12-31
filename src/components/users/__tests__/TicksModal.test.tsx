import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TicksModal from '../TicksModal'

jest.mock('../TickCard', () => ({
  __esModule: true,
  default: ({ tickId, onEdit }: any) => (
    <div data-testid='tick-card'>
      <span>{tickId}</span>
      {onEdit != null && (
        <button type='button' onClick={onEdit}>Edit {tickId}</button>
      )}
    </div>
  )
}))

const ticks = [
  { _id: 'tick-1', dateClimbed: 1700000000000, notes: 'One', style: 'Lead', attemptType: 'Send' },
  { _id: 'tick-2', dateClimbed: 1700000000001, notes: 'Two', style: 'TR', attemptType: 'Send' }
] as any

describe('TicksModal', () => {
  it('renders ticks and wires close/add-another/edit actions', async () => {
    const user = userEvent.setup()
    const setOpen = jest.fn()
    const setOpenForm = jest.fn()
    const setTicks = jest.fn()
    const onEditTick = jest.fn()

    render(
      <TicksModal
        open
        setOpen={setOpen}
        setTicks={setTicks}
        setOpenForm={setOpenForm}
        onEditTick={onEditTick}
        climbName='Test Climb'
        ticks={ticks}
      />
    )

    expect(screen.getByText('Ticks for Test Climb')).toBeInTheDocument()
    expect(screen.getAllByTestId('tick-card')).toHaveLength(2)
    expect(screen.getByText('tick-1')).toBeInTheDocument()
    expect(screen.getByText('tick-2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit tick-2' }))
    expect(setOpen).toHaveBeenCalledWith(false)
    expect(onEditTick).toHaveBeenCalledWith(ticks[1])

    setOpen.mockClear()
    await user.click(screen.getByRole('button', { name: 'Add another tick' }))
    expect(setOpen).toHaveBeenCalledWith(false)
    expect(setOpenForm).toHaveBeenCalledWith(true)

    setOpen.mockClear()
    await user.click(screen.getByRole('button', { name: 'Exit' }))
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  it('omits edit actions when onEditTick is not provided', () => {
    render(
      <TicksModal
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        setOpenForm={jest.fn()}
        climbName='Test Climb'
        ticks={ticks}
      />
    )

    expect(screen.queryByRole('button', { name: /Edit / })).not.toBeInTheDocument()
  })
})
