import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useMutation } from '@apollo/client'
import { useSession } from 'next-auth/react'
import TickForm from '../TickForm'
import TickCard from '../TickCard'
import { UserTicksContent } from '../../../app/[locale]/(default)/u/[username]/ticks/UserTicksContent'
import UserTicksPage, {
  generateMetadata,
  revalidate as ticksRevalidate
} from '../../../app/[locale]/(default)/u/[username]/ticks/page'
import { getTicksByUser } from '../../../js/graphql/api'
import { notFound } from 'next/navigation'

const mockMutationFns: Record<string, jest.Mock> = {}

jest.mock('@headlessui/react', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const Dialog = ({ children }: any): any => React.createElement('div', { 'data-testid': 'dialog' }, children)
  Dialog.Panel = ({ children }: any): any => React.createElement('div', { 'data-testid': 'dialog-panel' }, children)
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
    default: ({ options, value, onChange, label, displayName }: any) => React.createElement(
      'select',
      {
        'aria-label': label !== '' ? label : 'Attempt Type',
        value: value?.name ?? '',
        onChange: (event: any) => onChange(options.find((option: any) => option.name === event.target.value))
      },
      options.map((option: any) => React.createElement('option', { key: option.id, value: option.name }, displayName(option.name)))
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
  MUTATION_ADD_TICK: {},
  MUTATION_REMOVE_TICK_BY_ID: {}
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
    mockMutationFns.deleteTick = jest.fn().mockResolvedValue({
      data: { deleteTick: { removed: true } }
    })
    mockedUseMutation.mockImplementation(() => [mockMutationFns.addTick, { loading: false }])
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

  it('translates tick choices without changing the submitted style, attempt or grade', async () => {
    render(
      <TickForm
        open setOpen={jest.fn()} setTicks={jest.fn()} ticks={[]} isTicked={jest.fn()}
        climbId='climb-1' name='Regular Route' grade='5.12a' climbType={{ sport: true }}
      />, 'es'
    )
    expect(screen.getByLabelText('Estilo')).toHaveDisplayValue('De primero')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar ascensión' }))
    await waitFor(() => expect(mockMutationFns.addTick).toHaveBeenCalledWith({
      variables: { input: expect.objectContaining({ name: 'Regular Route', style: 'Lead', attemptType: 'Onsight', grade: '5.12a' }) }
    }))
  })

  it('keeps authored logbook content and filters by canonical styles in Spanish', () => {
    render(<UserTicksContent username='alice' ticks={[makeTick(0, { dateClimbed: null }), makeTick(1)]} />, 'es')
    expect(screen.getByRole('heading', { name: 'Registro de alice' })).toBeInTheDocument()
    expect(screen.getByText('Sin fecha')).toBeInTheDocument()
    expect(screen.getByText('Note 0')).toBeInTheDocument()
    const styles = screen.getByDisplayValue('Todos los estilos')
    fireEvent.change(styles, { target: { value: 'Lead' } })
    expect(styles).toHaveDisplayValue('De primero')
    expect(screen.getByText('Route 0')).toBeInTheDocument()
    expect(screen.queryByText('Route 1')).not.toBeInTheDocument()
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

    const attemptSelect = (): HTMLSelectElement => screen.getByLabelText<HTMLSelectElement>('Attempt Type')
    expect(attemptSelect().value).toBe('Send')

    fireEvent.click(screen.getByRole('button', { name: 'Submit Tick' }))
    await waitFor(() => {
      expect(mockMutationFns.addTick).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            name: 'Boulder Problem',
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
    expect(await screen.findByText('Could not save the tick. Please try again.')).toBeInTheDocument()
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

  it('renders TickCard and removes a tick on confirm', async () => {
    mockedUseMutation.mockImplementation(() => [mockMutationFns.deleteTick, { loading: false }])
    const ticks = [makeTick(0), makeTick(1)]
    const setTicks = jest.fn()
    render(
      <TickCard
        tickId='tick-0'
        ticks={ticks}
        setTicks={setTicks}
        dateClimbed={1700000000000}
        notes='Nice climb'
        style='Lead'
        attemptType='Send'
      />
    )
    expect(screen.getByText('Nice climb')).toBeInTheDocument()
    expect(screen.getByText('Lead')).toBeInTheDocument()
    expect(screen.getByText('Send')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('alert-confirm'))
    await waitFor(() => expect(mockMutationFns.deleteTick).toHaveBeenCalledWith({ variables: { _id: 'tick-0' } }))
    await waitFor(() => expect(setTicks).toHaveBeenCalledWith([ticks[1]]))

    mockMutationFns.deleteTick.mockResolvedValueOnce({ data: { deleteTick: { removed: false } } })
    fireEvent.click(screen.getByTestId('alert-confirm'))
    await waitFor(() => expect(mockMutationFns.deleteTick).toHaveBeenCalledTimes(2))
    expect(setTicks).toHaveBeenCalledTimes(1)
  })

  it('renders TickCard without a date', () => {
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
    expect(screen.getByText('1 total tick')).toBeInTheDocument()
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
