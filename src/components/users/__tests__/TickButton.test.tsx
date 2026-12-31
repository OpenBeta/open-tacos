import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSession } from 'next-auth/react'
import { getTicksByUserAndClimb } from '../../../js/graphql/api'
import { TickType } from '../../../js/types'
import TickButton from '../TickButton'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

jest.mock('../../../js/graphql/api', () => ({
  getTicksByUserAndClimb: jest.fn()
}))

jest.mock('../TickForm', () => ({
  __esModule: true,
  default: ({ open, climbId, editingTick, setOpen, onClose }: any) => (
    <div
      data-testid='tick-form'
      data-open={String(open)}
      data-climb={climbId}
      data-editing-id={editingTick?._id ?? ''}
    >
      <button
        type='button'
        onClick={() => {
          setOpen(false)
          onClose?.()
        }}
      >
        Close form
      </button>
    </div>
  )
}))

jest.mock('../TicksModal', () => ({
  __esModule: true,
  default: ({ open, climbName, ticks, setOpen, setOpenForm, onEditTick }: any) => (
    <div
      data-testid='ticks-modal'
      data-open={String(open)}
      data-name={climbName}
      data-count={Array.isArray(ticks) ? ticks.length : 0}
    >
      {Array.isArray(ticks) && ticks[0] != null && (
        <button type='button' onClick={() => onEditTick?.(ticks[0])}>
          Edit first tick
        </button>
      )}
      <button
        type='button'
        onClick={() => {
          setOpen(false)
          setOpenForm(true)
        }}
      >
        Add tick from modal
      </button>
    </div>
  )
}))

const mockedUseSession = useSession as jest.Mock
const mockedGetTicks = getTicksByUserAndClimb as jest.Mock

const climbProps = {
  climbId: 'climb-1',
  areaId: 'area-1',
  name: 'Test Climb',
  grade: '5.10a',
  climbType: { sport: true }
}

const tick = {
  _id: 'tick-1',
  dateClimbed: 1700000000000,
  notes: 'good',
  style: 'Lead',
  attemptType: 'Send'
} as unknown as TickType

describe('TickButton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { uuid: 'user-1' } } }
    })
    mockedGetTicks.mockResolvedValue([])
  })

  it('renders nothing for unauthenticated users or missing climb identifiers', () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })

    const unauthenticated = render(<TickButton {...climbProps} />)
    expect(unauthenticated.container).toBeEmptyDOMElement()
    expect(mockedGetTicks).not.toHaveBeenCalled()

    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { uuid: 'user-1' } } }
    })
    const missingId = render(
      <TickButton climbId={undefined as any} areaId={null as any} climbType={{}} />
    )
    expect(missingId.container).toBeEmptyDOMElement()
  })

  it('shows loading, fetches ticks and opens the tick form when there are no ticks', async () => {
    let resolveTicks: (ticks: TickType[]) => void = () => {}
    mockedGetTicks.mockReturnValue(new Promise<TickType[]>(resolve => {
      resolveTicks = resolve
    }))
    const user = userEvent.setup()

    render(<TickButton {...climbProps} />)

    expect(screen.getByRole('button', { name: 'Working on it...' })).toBeInTheDocument()
    expect(mockedGetTicks).toHaveBeenCalledWith('climb-1', 'user-1')

    await act(async () => {
      resolveTicks([])
      await new Promise(resolve => setTimeout(resolve, 0))
    })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Tick this climb' })).toBeInTheDocument()
    })
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-open', 'false')

    await user.click(screen.getByRole('button', { name: 'Tick this climb' }))
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-open', 'true')
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-climb', 'climb-1')
  })

  it('switches to View Ticks and opens the ticks modal when ticks exist', async () => {
    mockedGetTicks.mockResolvedValue([tick])
    const user = userEvent.setup()

    await act(async () => {
      render(<TickButton {...climbProps} />)
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    const viewButton = await screen.findByRole('button', { name: /View Ticks/i })
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-count', '1')

    await user.click(viewButton)

    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-open', 'true')
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-name', 'Test Climb')
  })

  it('opens TickForm in edit mode from TicksModal and returns to TicksModal on close', async () => {
    mockedGetTicks.mockResolvedValue([tick])
    const user = userEvent.setup()

    await act(async () => {
      render(<TickButton {...climbProps} />)
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    await user.click(await screen.findByRole('button', { name: /View Ticks/i }))
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-open', 'true')

    await user.click(screen.getByRole('button', { name: 'Edit first tick' }))
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-open', 'true')
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-editing-id', 'tick-1')

    await user.click(screen.getByRole('button', { name: 'Close form' }))
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-editing-id', '')
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-open', 'true')

    await user.click(screen.getByRole('button', { name: 'Add tick from modal' }))
    expect(screen.getByTestId('ticks-modal')).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-open', 'true')
    expect(screen.getByTestId('tick-form')).toHaveAttribute('data-editing-id', '')
  })
})
