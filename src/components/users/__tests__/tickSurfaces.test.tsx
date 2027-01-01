import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useMutation } from '@apollo/client'
import { useSession } from 'next-auth/react'
import TickForm from '../TickForm'
import TickCard from '../TickCard'
import { UserTicksContent } from '../../../app/(default)/u/[username]/ticks/UserTicksContent'
import UserTicksPage, {
  generateMetadata,
  revalidate as ticksRevalidate
} from '../../../app/(default)/u/[username]/ticks/page'
import { getTicksByUser } from '../../../js/graphql/api'
import { notFound } from 'next/navigation'

const mockMutationFns: Record<string, jest.Mock> = {}

jest.mock('@headlessui/react', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const Dialog = ({ children }: any): any => React.createElement('div', { 'data-testid': 'dialog' }, children)
  Dialog.Panel = ({ children }: any): any => React.createElement('div', { 'data-testid': 'dialog-panel' }, children)
  Dialog.Title = ({ children }: any): any => React.createElement('h3', { 'data-testid': 'dialog-title' }, children)
  const Transition = {
    Root: ({ show, children }: { show: boolean, children: any }): any => show ? React.createElement('div', null, children) : null,
    Child: ({ children }: any): any => React.createElement(React.Fragment, null, children)
  }
  return { __esModule: true, Dialog, Transition }
})
jest.mock('@apollo/client', () => ({
  useMutation: jest.fn()
}))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('next/navigation', () => ({
  notFound: jest.fn(),
  useRouter: jest.fn(() => ({ push: jest.fn(), refresh: jest.fn() }))
}))
jest.mock('next/dynamic', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: () => (props: any) => React.createElement(
      'div',
      { 'data-testid': 'charts-section' },
      `charts:${String(props.tickList?.length ?? 0)}`
    )
  }
})
jest.mock('../../ui/ComboBox', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: ({ options, value, onChange, label }: any) => React.createElement(
      'select',
      {
        'aria-label': label === 'Style' ? 'Style' : 'Attempt Type',
        value: value?.name ?? '',
        onChange: (event: any) => onChange(options.find((option: any) => option.name === event.target.value))
      },
      options.map((option: any) => React.createElement('option', { key: option.id, value: option.name }, option.name))
    )
  }
})
jest.mock('../../ui/Tooltip', () => ({
  __esModule: true,
  default: ({ children }: any) => <span>{children}</span>
}))
jest.mock('../../ui/micro/AlertDialogue', () => ({
  __esModule: true,
  default: ({ button, children, onConfirm }: any) => (
    <div data-testid='alert-dialogue'>
      {button}
      <button type='button' data-testid='alert-confirm' onClick={onConfirm}>Confirm</button>
      {children}
    </div>
  ),
  LeanAlert: ({ title, description, children }: any) => (
    <div data-testid='lean-alert'>
      <div>{title}</div>
      <div>{description}</div>
      {children}
    </div>
  ),
  AlertAction: ({ children, ...rest }: any) => <button type='button' {...rest}>{children}</button>
}))
jest.mock('../ImportFromMtnProj', () => ({
  __esModule: true,
  default: ({ username }: any) => <div data-testid='import-mtn-proj'>{username}</div>
}))
jest.mock('../../../js/graphql/Client', () => ({ graphqlClient: {} }))
jest.mock('../../../js/graphql/gql/fragments', () => ({
  MUTATION_ADD_TICK: 'MUTATION_ADD_TICK',
  MUTATION_EDIT_TICK: 'MUTATION_EDIT_TICK',
  MUTATION_REMOVE_TICK_BY_ID: 'MUTATION_REMOVE_TICK_BY_ID'
}))
jest.mock('../../../js/graphql/api', () => ({
  getTicksByUser: jest.fn()
}))

const mockedUseMutation = useMutation as jest.Mock
const mockedUseSession = useSession as jest.Mock
const mockedGetTicksByUser = getTicksByUser as jest.Mock
const mockedNotFound = notFound as unknown as jest.Mock

const sessionState = { user: { metadata: { uuid: 'user-1' } } }

function makeTick (index: number, overrides: any = {}): any {
  const base = 1700000000000
  return {
    _id: `tick-${index}`,
    climbId: `climb-${index}`,
    name: `Route ${index}`,
    grade: '5.10a',
    style: index % 2 === 0 ? 'Lead' : 'TR',
    attemptType: index % 3 === 0 ? 'Send' : 'Attempt',
    dateClimbed: base - index * 1000,
    notes: index % 2 === 0 ? `Note ${index}` : '',
    ...overrides
  }
}

describe('user tick surfaces', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMutationFns.addTick = jest.fn().mockResolvedValue({
      data: { addTick: { _id: 'new-tick', name: 'Route' } }
    })
    mockMutationFns.editTick = jest.fn().mockResolvedValue({
      data: {
        editTick: {
          _id: 'tick-0',
          userId: 'user-1',
          climbId: 'climb-0',
          name: 'Route 0',
          grade: '5.10a',
          style: 'TR',
          attemptType: 'Send',
          dateClimbed: new Date(2024, 4, 6).getTime(),
          notes: 'Updated notes',
          source: 'OB'
        }
      }
    })
    mockMutationFns.deleteTick = jest.fn().mockResolvedValue({
      data: { deleteTick: { removed: true } }
    })
    mockedUseMutation.mockImplementation((mutation) => {
      if (mutation === 'MUTATION_EDIT_TICK') return [mockMutationFns.editTick, { loading: false }]
      if (mutation === 'MUTATION_REMOVE_TICK_BY_ID') return [mockMutationFns.deleteTick, { loading: false }]
      return [mockMutationFns.addTick, { loading: false }]
    })
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: sessionState
    })
    mockedGetTicksByUser.mockResolvedValue([makeTick(0), makeTick(1)])
    mockedNotFound.mockImplementation(() => { throw new Error('NEXT_NOT_FOUND') })
  })

  it('renders TickForm style/attempt options for all discipline branches', () => {
    const allDisciplines = {
      sport: true,
      tr: true,
      aid: true,
      bouldering: true,
      deepwatersolo: true
    }
    const { rerender } = render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Route'
        grade='5.10a'
        climbType={allDisciplines}
      />
    )
    const styleSelect = screen.getByLabelText<HTMLSelectElement>('Style')
    const styleValues = Array.from(styleSelect.options).map(option => option.value)
    expect(styleValues).toEqual(expect.arrayContaining(['Lead', 'Follow', 'Boulder', 'TR', 'Aid', 'Solo']))
    expect(screen.getByText(/Date Climbed/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submit Tick' })).toBeInTheDocument()

    const attemptSelect = (): HTMLSelectElement => screen.getByLabelText<HTMLSelectElement>('Attempt Type')
    expect(Array.from(attemptSelect().options).map(o => o.value)).toEqual(expect.arrayContaining(['Onsight', 'Flash', 'Redpoint', 'Repeat']))
    fireEvent.change(styleSelect, { target: { value: 'Solo' } })
    expect(Array.from(attemptSelect().options).map(o => o.value)).toEqual(expect.arrayContaining(['Onsight', 'Repeat']))
    fireEvent.change(styleSelect, { target: { value: 'Boulder' } })
    expect(Array.from(attemptSelect().options).map(o => o.value)).toEqual(expect.arrayContaining(['Flash', 'Send', 'Attempt']))
    expect(attemptSelect().value).toBe('Send')
    fireEvent.change(styleSelect, { target: { value: 'TR' } })
    expect(Array.from(attemptSelect().options).map(o => o.value)).toEqual(expect.arrayContaining(['Send', 'Attempt']))
    fireEvent.change(styleSelect, { target: { value: 'Aid' } })
    expect(Array.from(attemptSelect().options).map(o => o.value)).toEqual(expect.arrayContaining(['Send', 'Attempt']))
    fireEvent.change(styleSelect, { target: { value: '\u00A0' } })
    expect(attemptSelect().options).toHaveLength(1)

    rerender(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Route'
        grade='5.10a'
        climbType={{}}
      />
    )
    const defaultStyles = Array.from(screen.getByLabelText<HTMLSelectElement>('Style').options).map(o => o.value)
    expect(defaultStyles).toEqual(expect.arrayContaining(['Lead', 'Follow', 'TR', 'Solo', 'Boulder', 'Aid']))
  })

  it('submits a valid tick, resets inputs and appends the tick', async () => {
    const setOpen = jest.fn()
    const setTicks = jest.fn()
    const isTicked = jest.fn()
    const existing = makeTick(0)
    render(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[existing]}
        isTicked={isTicked}
        climbId='climb-1'
        name='Regular Route'
        grade='5.12a'
        climbType={{ sport: true }}
      />
    )

    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Great route' } })
    fireEvent.change(screen.getByLabelText(/Date Climbed/), { target: { value: '2024-05-06' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))

    await waitFor(() => {
      expect(mockMutationFns.addTick).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            name: 'Regular Route',
            notes: 'Great route',
            climbId: 'climb-1',
            userId: 'user-1',
            grade: '5.12a',
            source: 'OB'
          })
        }
      })
    })
    await waitFor(() => {
      expect(isTicked).toHaveBeenCalledWith(true)
      expect(setOpen).toHaveBeenCalledWith(false)
      expect(setTicks).toHaveBeenCalledWith([existing, { _id: 'new-tick', name: 'Route' }])
    })
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('submits an undated tick when the date is cleared', async () => {
    const setOpen = jest.fn()
    render(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={jest.fn()}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.12a'
        climbType={{ sport: true }}
      />
    )

    fireEvent.change(screen.getByLabelText(/Date Climbed/), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))

    await waitFor(() => {
      expect(mockMutationFns.addTick).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            name: 'Regular Route',
            dateClimbed: null
          })
        }
      })
    })
    await waitFor(() => expect(setOpen).toHaveBeenCalledWith(false))
  })

  it('defaults boulder ticks to Send and keeps Send after submitting/resetting', async () => {
    const setOpen = jest.fn()
    const setTicks = jest.fn()
    const isTicked = jest.fn()
    render(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[]}
        isTicked={isTicked}
        climbId='climb-1'
        name='Boulder Problem'
        grade='V4'
        climbType={{ bouldering: true }}
      />
    )

    const grade = screen.getByLabelText('Grade')
    expect(grade).toHaveValue('V4')
    expect(screen.queryByRole('option', { name: '5.10a' })).toBeNull()
    fireEvent.change(grade, { target: { value: 'V6' } })
    const attemptSelect = (): HTMLSelectElement => screen.getByLabelText<HTMLSelectElement>('Attempt Type')
    expect(attemptSelect().value).toBe('Send')

    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))
    await waitFor(() => {
      expect(mockMutationFns.addTick).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            name: 'Boulder Problem',
            grade: 'V6',
            style: 'Boulder',
            attemptType: 'Send'
          })
        }
      })
    })
    await waitFor(() => expect(setOpen).toHaveBeenCalledWith(false))
    expect(attemptSelect().value).toBe('Send')
  })

  it('validates invalid ticks and displays duplicate and generic errors', async () => {
    const { unmount } = render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='A'
        grade='5.10a'
        climbType={{ sport: true }}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))
    expect(await screen.findByText('Minimum 2 characters')).toBeInTheDocument()
    expect(mockMutationFns.addTick).not.toHaveBeenCalled()
    unmount()

    mockMutationFns.addTick.mockRejectedValueOnce({
      graphQLErrors: [{ extensions: { exception: { code: 11000 } } }]
    })
    const duplicate = render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))
    expect(await screen.findByText('Error, duplicate tick found')).toBeInTheDocument()
    duplicate.unmount()

    mockMutationFns.addTick.mockRejectedValueOnce({ message: 'GraphQL failure' })
    render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))
    expect(await screen.findByText('GraphQL failure')).toBeInTheDocument()
  })

  it('does not update state when addTick returns empty data', async () => {
    mockMutationFns.addTick.mockResolvedValueOnce({ data: null })
    const setTicks = jest.fn()
    render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={setTicks}
        ticks={[]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))
    await waitFor(() => expect(mockMutationFns.addTick).toHaveBeenCalled())
    expect(setTicks).not.toHaveBeenCalled()
  })

  it('prefills TickForm in edit mode and submits via editTick without calling addTick', async () => {
    const existingDate = new Date(2024, 2, 15).getTime()
    const tickToEdit = makeTick(0, {
      userId: 'user-1',
      climbId: 'climb-1',
      name: 'Regular Route',
      grade: '5.11c',
      style: 'Lead',
      attemptType: 'Redpoint',
      dateClimbed: existingDate,
      notes: 'Original beta',
      source: 'MP'
    })
    const otherTick = makeTick(1)
    const setOpen = jest.fn()
    const setTicks = jest.fn()
    const onClose = jest.fn()
    const updatedTick = {
      ...tickToEdit,
      style: 'TR',
      attemptType: 'Send',
      dateClimbed: new Date(2024, 4, 6).getTime(),
      notes: 'Fixed typo'
    }
    mockMutationFns.editTick.mockResolvedValueOnce({ data: { editTick: updatedTick } })

    render(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[tickToEdit, otherTick]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={tickToEdit}
        onClose={onClose}
      />
    )

    expect(screen.getByLabelText('Grade')).toHaveValue('5.11c')
    expect(screen.queryByRole('option', { name: 'V4' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Grade'), { target: { value: '5.12b' } })
    expect(screen.getByText('Edit Tick')).toBeInTheDocument()
    expect(screen.getByLabelText(/Date Climbed/)).toHaveValue('2024-03-15')
    expect(screen.getByLabelText<HTMLSelectElement>('Style').value).toBe('Lead')
    expect(screen.getByLabelText<HTMLSelectElement>('Attempt Type').value).toBe('Redpoint')
    expect(screen.getByLabelText('Notes')).toHaveValue('Original beta')

    fireEvent.change(screen.getByLabelText(/Date Climbed/), { target: { value: '2024-05-06' } })
    fireEvent.change(screen.getByLabelText('Style'), { target: { value: 'TR' } })
    fireEvent.change(screen.getByLabelText('Attempt Type'), { target: { value: 'Send' } })
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Fixed typo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() => {
      expect(mockMutationFns.editTick).toHaveBeenCalledWith({
        variables: {
          input: {
            _id: 'tick-0',
            updatedTick: expect.objectContaining({
              name: 'Regular Route',
              notes: 'Fixed typo',
              climbId: 'climb-1',
              userId: 'user-1',
              style: 'TR',
              attemptType: 'Send',
              dateClimbed: new Date('2024-05-06'),
              grade: '5.12b',
              source: 'MP'
            })
          }
        }
      })
    })
    expect(mockMutationFns.addTick).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(setTicks).toHaveBeenCalledWith([updatedTick, otherTick])
      expect(setOpen).toHaveBeenCalledWith(false)
      expect(onClose).toHaveBeenCalled()
    })
  })

  it('cancels editing without mutating and resets discarded changes on reopen', () => {
    const tickToEdit = makeTick(0, {
      dateClimbed: new Date(2024, 2, 15).getTime(),
      style: 'Lead',
      attemptType: 'Flash',
      notes: 'Keep me'
    })
    const setOpen = jest.fn()
    const setTicks = jest.fn()
    const onClose = jest.fn()

    const { rerender } = render(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[tickToEdit]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={tickToEdit}
        onClose={onClose}
      />
    )

    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Discarded edit' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(mockMutationFns.editTick).not.toHaveBeenCalled()
    expect(mockMutationFns.addTick).not.toHaveBeenCalled()
    expect(setTicks).not.toHaveBeenCalled()
    expect(setOpen).toHaveBeenCalledWith(false)
    expect(onClose).toHaveBeenCalled()

    rerender(
      <TickForm
        open={false}
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[tickToEdit]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={null}
        onClose={onClose}
      />
    )
    rerender(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[tickToEdit]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={tickToEdit}
        onClose={onClose}
      />
    )

    expect(screen.getByLabelText('Notes')).toHaveValue('Keep me')
  })

  it('keeps the stored date and missing grade when editing only notes', async () => {
    const dateClimbed = Date.parse('2024-05-06T12:00:00Z')
    const tick = makeTick(0, { dateClimbed, grade: null, attemptType: 'Flash' })
    render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={jest.fn()}
        ticks={[tick]}
        isTicked={jest.fn()}
        climbId={tick.climbId}
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={tick}
      />
    )

    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Typo fixed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() => expect(mockMutationFns.editTick).toHaveBeenCalled())
    expect(mockMutationFns.editTick.mock.calls[0][0].variables.input.updatedTick).toMatchObject({
      notes: 'Typo fixed',
      dateClimbed: new Date(dateClimbed),
      grade: null
    })
  })

  it('preserves undated ticks and unset fields when editing', async () => {
    const undatedTick = makeTick(0, {
      userId: 'user-1',
      climbId: 'climb-1',
      name: 'Regular Route',
      grade: '5.10d',
      style: '',
      attemptType: '',
      dateClimbed: null,
      notes: 'Old note',
      source: 'OB'
    })
    const setTicks = jest.fn()
    const setOpen = jest.fn()
    const updatedTick = { ...undatedTick, notes: 'Updated undated note' }
    mockMutationFns.editTick.mockResolvedValueOnce({ data: { editTick: updatedTick } })

    render(
      <TickForm
        open
        setOpen={setOpen}
        setTicks={setTicks}
        ticks={[undatedTick]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={undatedTick}
      />
    )

    expect(screen.getByLabelText(/Date Climbed/)).toHaveValue('')
    expect(screen.getByLabelText<HTMLSelectElement>('Style').value).toBe('\u00A0')
    expect(screen.getByLabelText<HTMLSelectElement>('Attempt Type').value).toBe('\u00A0')

    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Updated undated note' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() => {
      expect(mockMutationFns.editTick).toHaveBeenCalledWith({
        variables: {
          input: {
            _id: 'tick-0',
            updatedTick: expect.objectContaining({
              name: 'Regular Route',
              notes: 'Updated undated note',
              climbId: 'climb-1',
              userId: 'user-1',
              style: null,
              attemptType: null,
              dateClimbed: null,
              grade: '5.10d',
              source: 'OB'
            })
          }
        }
      })
    })
    await waitFor(() => {
      expect(setTicks).toHaveBeenCalledWith([updatedTick])
      expect(setOpen).toHaveBeenCalledWith(false)
    })
  })

  it('displays editTick errors and does not update state on empty editTick response', async () => {
    const tickToEdit = makeTick(0, { dateClimbed: null, notes: 'Note' })
    const setTicks = jest.fn()
    mockMutationFns.editTick.mockRejectedValueOnce({ message: 'Edit failed' })

    render(
      <TickForm
        open
        setOpen={jest.fn()}
        setTicks={setTicks}
        ticks={[tickToEdit]}
        isTicked={jest.fn()}
        climbId='climb-1'
        name='Regular Route'
        grade='5.10a'
        climbType={{ sport: true }}
        editingTick={tickToEdit}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(await screen.findByText('Edit failed')).toBeInTheDocument()
    expect(setTicks).not.toHaveBeenCalled()

    mockMutationFns.editTick.mockResolvedValueOnce({ data: { editTick: null } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() => expect(mockMutationFns.editTick).toHaveBeenCalledTimes(2))
    expect(setTicks).not.toHaveBeenCalled()
  })

  it('renders TickCard, triggers onEdit when provided, and removes a tick on confirm', async () => {
    const ticks = [makeTick(0), makeTick(1)]
    const setTicks = jest.fn()
    const onEdit = jest.fn()
    render(
      <TickCard
        tickId='tick-0'
        ticks={ticks}
        setTicks={setTicks}
        dateClimbed={1700000000000}
        notes='Nice climb'
        style='Lead'
        attemptType='Send'
        onEdit={onEdit}
      />
    )
    expect(screen.getByText('Nice climb')).toBeInTheDocument()
    expect(screen.getByText('Lead')).toBeInTheDocument()
    expect(screen.getByText('Send')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit tick' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByTestId('alert-confirm'))
    await waitFor(() => expect(mockMutationFns.deleteTick).toHaveBeenCalledWith({ variables: { _id: 'tick-0' } }))
    await waitFor(() => expect(setTicks).toHaveBeenCalledWith([ticks[1]]))

    mockMutationFns.deleteTick.mockResolvedValueOnce({ data: { deleteTick: { removed: false } } })
    fireEvent.click(screen.getByTestId('alert-confirm'))
    await waitFor(() => expect(mockMutationFns.deleteTick).toHaveBeenCalledTimes(2))
    expect(setTicks).toHaveBeenCalledTimes(1)
  })

  it('renders TickCard without a date and hides Edit when onEdit is omitted', () => {
    render(
      <TickCard
        tickId='tick-0'
        ticks={[]}
        setTicks={jest.fn()}
        dateClimbed={null}
        notes='Unknown day'
        style='Lead'
        attemptType='Send'
      />
    )
    expect(screen.getByText('No date')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit tick' })).not.toBeInTheDocument()
  })

  it('handles undated ticks in UserTicksContent', () => {
    const mixed = [
      makeTick(0, { dateClimbed: null }),
      makeTick(1, { dateClimbed: 1700000000000 }),
      makeTick(2, { dateClimbed: null })
    ]
    const { unmount } = render(<UserTicksContent username='alice' ticks={mixed} />)
    expect(screen.getByText('3 total ticks')).toBeInTheDocument()
    expect(screen.getByText(/Last tick:/)).toBeInTheDocument()
    expect(screen.getAllByText('No date').length).toBeGreaterThan(0)
    unmount()

    render(<UserTicksContent username='bob' ticks={[makeTick(3, { dateClimbed: null })]} />)
    expect(screen.getByText('1 total ticks')).toBeInTheDocument()
    expect(screen.queryByText(/Last tick:/)).not.toBeInTheDocument()
    expect(screen.getAllByText('No date').length).toBeGreaterThan(0)
  })

  it('renders UserTicksContent filters, views, pagination and empty state', async () => {
    const ticks = Array.from({ length: 45 }, (_, index) => makeTick(index))
    const { container, unmount } = render(<UserTicksContent username='alice' ticks={ticks} />)

    expect(screen.getByRole('heading', { name: "alice's Logbook" })).toBeInTheDocument()
    expect(screen.getByText('45 total ticks')).toBeInTheDocument()
    expect(screen.getByTestId('charts-section')).toHaveTextContent('charts:45')
    expect(screen.getByTestId('import-mtn-proj')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View Profile' })).toHaveAttribute('href', '/u/alice')

    const selects = screen.getAllByRole('combobox')
    expect(selects).toHaveLength(2)
    fireEvent.change(selects[0], { target: { value: 'Lead' } })
    expect(screen.getByText('Showing 23 of 45 ticks')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument()

    fireEvent.change(selects[1], { target: { value: 'Attempt' } })
    expect(screen.getByText(/Showing \d+ of 45 ticks/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument()
    expect(screen.getByText('45 total ticks')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Table view' }))
    expect(container.querySelectorAll('table tbody tr')).toHaveLength(20)
    expect(container.querySelector('table')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Card view' }))
    expect(container.querySelectorAll('.card')).toHaveLength(20)

    const pageButtons = screen.getAllByRole('button', { name: /^\d+$/ })
    fireEvent.click(pageButtons[1])
    expect(pageButtons[1]).toHaveClass('btn-primary')
    expect(screen.getByText('Route 20')).toBeInTheDocument()

    unmount()
    render(<UserTicksContent username='bob' ticks={[]} />)
    expect(screen.getByText('No ticks yet')).toBeInTheDocument()
    expect(screen.getByText('Start logging your climbs to build your logbook')).toBeInTheDocument()
    expect(screen.queryByTestId('charts-section')).not.toBeInTheDocument()
  })

  it('renders table view, card badges/notes and pagination ellipsis/next-prev flows', () => {
    const ticks = Array.from({ length: 145 }, (_, index) => makeTick(index, {
      style: index === 0 ? '' : (index % 2 === 0 ? 'Lead' : 'TR'),
      attemptType: index === 0 ? '' : (index % 3 === 0 ? 'Send' : 'Attempt'),
      notes: index === 0 ? '' : `Note ${index}`
    }))
    const { container } = render(<UserTicksContent username='alice' ticks={ticks} />)
    expect(screen.getAllByText('...').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('button', { name: '1' })).toHaveClass('btn-primary')

    fireEvent.click(screen.getByRole('button', { name: 'Table view' }))
    expect(container.querySelectorAll('tbody tr')).toHaveLength(20)
    const row = container.querySelector('tbody tr')
    expect(row).toBeInTheDocument()
    expect(row?.querySelectorAll('.badge').length).toBeLessThan(5)

    fireEvent.click(screen.getByRole('button', { name: 'Card view' }))
    const firstCard = container.querySelector('.card')
    expect(firstCard).toBeInTheDocument()
    expect(firstCard?.textContent).not.toContain('Note 0')
    expect(firstCard?.querySelector('.badge-outline')).toBeNull()

    const pagination = container.querySelector('.justify-center.items-center.gap-2') as HTMLElement
    const paginationButtons = pagination.querySelectorAll('button')
    const prevButton = paginationButtons[0]
    const nextButton = paginationButtons[paginationButtons.length - 1]
    expect(prevButton).toBeDisabled()
    fireEvent.click(nextButton)
    fireEvent.click(nextButton)
    fireEvent.click(nextButton)
    expect(screen.getByRole('button', { name: '4' })).toHaveClass('btn-primary')
    expect(screen.getAllByText('...').length).toBeGreaterThanOrEqual(2)
    fireEvent.click(prevButton)
    expect(screen.getByRole('button', { name: '3' })).toHaveClass('btn-primary')
    fireEvent.click(screen.getByRole('button', { name: '8' }))
    expect(screen.getByRole('button', { name: '8' })).toHaveClass('btn-primary')
  })

  it('renders ticks page with metadata and notFound handling', async () => {
    expect(ticksRevalidate).toBe(10)
    await expect(generateMetadata({ params: Promise.resolve({ username: 'alice' }) })).resolves.toEqual({
      title: "alice's Ticks - OpenBeta",
      description: "View alice's climbing logbook and tick list"
    })
    await expect(generateMetadata({ params: Promise.resolve({ username: 'bob' }) })).resolves.toEqual({
      title: "bob's Ticks - OpenBeta",
      description: "View bob's climbing logbook and tick list"
    })

    const element = await UserTicksPage({ params: Promise.resolve({ username: 'alice' }) })
    render(element)
    expect(screen.getByRole('heading', { name: "alice's Logbook" })).toBeInTheDocument()
    expect(screen.getByText('Route 0')).toBeInTheDocument()
    expect(screen.getByText('2 total ticks')).toBeInTheDocument()
    expect(mockedGetTicksByUser).toHaveBeenCalledWith({ username: 'alice' })

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedGetTicksByUser.mockRejectedValueOnce(new Error('network'))
    await expect(UserTicksPage({ params: Promise.resolve({ username: 'broken' }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(errorSpy).toHaveBeenCalledWith('Error fetching ticks:', expect.any(Error))
    errorSpy.mockRestore()
  })
})
