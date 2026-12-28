import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useSession } from 'next-auth/react'
import { SidebarNav } from '../components/SidebarNav'
import useUpdateClimbsCmd from '../../../../../../js/hooks/useUpdateClimbsCmd'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('../../../../../../js/hooks/useUpdateClimbsCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../../../../components/ui/Tooltip', () => ({
  __esModule: true,
  default: ({ children }: any) => <span>{children}</span>
}))
jest.mock('../../../../../../components/edit/ArticleLastUpdate', () => ({
  ArticleLastUpdate: (props: any) => (
    <div
      data-testid='article-last-update'
      data-created={String(props.createdAt)}
      data-updated={String(props.updatedAt)}
    />
  )
}))

const mockedUseSession = useSession as jest.Mock
const mockedUseUpdateClimbsCmd = useUpdateClimbsCmd as jest.Mock
let mockUpdateClimbCmd: jest.Mock

function makeClimb (overrides: any = {}): any {
  return {
    id: 'climb-1',
    name: 'Regular Northwest Face',
    grades: {},
    length: 100,
    fa: 'Old FA',
    parent: {
      gradeContext: 'US',
      metadata: { isBoulder: false }
    },
    type: {
      sport: true,
      trad: false,
      aid: false,
      tr: false,
      bouldering: false,
      ice: false,
      mixed: false,
      alpine: false,
      snow: false,
      deepwatersolo: false
    },
    authorMetadata: {
      createdAt: null,
      updatedAt: null,
      createdByUser: null,
      updatedByUser: null
    },
    ...overrides
  }
}

async function submitForm (): Promise<void> {
  const save = screen.getByRole('button', { name: 'Save' })
  await waitFor(() => expect(save).toBeEnabled())
  fireEvent.click(save)
}

describe('edit climb SidebarNav', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    mockUpdateClimbCmd = jest.fn().mockResolvedValue(undefined)
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedUseUpdateClimbsCmd.mockReturnValue({ updateClimbCmd: mockUpdateClimbCmd })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('renders rope climb fields and submits dirty grade and disciplines', async () => {
    render(
      <SidebarNav
        uuid='climb-1'
        parentId='area-1'
        pageDataForEdit={makeClimb()}
      />
    )

    expect(screen.getByRole('textbox', { name: 'YDS Grade' })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(100)
    expect(screen.getByRole('textbox', { name: 'First Ascent' })).toHaveValue('Old FA')
    expect(screen.getByRole('checkbox', { name: 'Sport' })).toBeChecked()
    expect(screen.queryByTestId('article-last-update')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(mockedUseUpdateClimbsCmd).toHaveBeenCalledWith({
      parentId: 'area-1',
      accessToken: 'token-123'
    })

    fireEvent.change(screen.getByRole('textbox', { name: 'YDS Grade' }), { target: { value: '5.11a' } })
    await submitForm()

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{
          id: 'climb-1',
          grade: '5.11a',
          disciplines: { sport: true, trad: false, aid: false, tr: false },
          length: 100,
          fa: 'Old FA'
        }]
      })
    })
  })

  it('submits dirty disciplines, length and first ascent edits', async () => {
    render(
      <SidebarNav
        uuid='climb-1'
        parentId='area-1'
        pageDataForEdit={makeClimb()}
      />
    )

    fireEvent.click(screen.getByRole('checkbox', { name: 'Trad' }))
    const length = screen.getByRole('spinbutton', { name: 'Length' })
    fireEvent.change(length, { target: { value: '150' } })
    const fa = screen.getByRole('textbox', { name: 'First Ascent' })
    fireEvent.change(fa, { target: { value: '  New FA  ' } })
    await submitForm()

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{
          id: 'climb-1',
          disciplines: {
            sport: true,
            trad: true,
            aid: false,
            tr: false
          },
          length: 150,
          fa: 'New FA'
        }]
      })
    })
  })

  it('forces bouldering discipline for boulder grade edits', async () => {
    render(
      <SidebarNav
        uuid='climb-boulder'
        parentId='area-1'
        pageDataForEdit={makeClimb({
          parent: { gradeContext: 'US', metadata: { isBoulder: true } },
          type: { bouldering: true },
          length: null,
          fa: null
        })}
      />
    )

    expect(screen.getByRole('textbox', { name: 'Bouldering Grade' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Bouldering' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Bouldering' })).toBeDisabled()
    expect(screen.queryByRole('textbox', { name: 'YDS Grade' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('textbox', { name: 'Bouldering Grade' }), { target: { value: 'V5' } })
    await submitForm()

    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{
          id: 'climb-boulder',
          grade: 'V5',
          disciplines: { bouldering: true }
        }]
      })
    })
  })

  it('detects bouldering discipline mix and renders update metadata', () => {
    const created = new Date('2024-01-01T00:00:00Z').getTime()
    const { unmount } = render(
      <SidebarNav
        uuid='climb-2'
        parentId='area-1'
        pageDataForEdit={makeClimb({
          type: { bouldering: true },
          length: 0,
          fa: '',
          authorMetadata: {
            createdAt: created,
            updatedAt: created,
            createdByUser: 'alice',
            updatedByUser: 'bob'
          }
        })}
      />
    )
    expect(screen.getByRole('textbox', { name: 'Bouldering Grade' })).toBeInTheDocument()
    expect(screen.getByTestId('article-last-update')).toHaveAttribute('data-created', String(created))
    expect(screen.getByTestId('article-last-update')).toHaveAttribute('data-updated', String(created))
    unmount()

    render(
      <SidebarNav
        uuid='climb-2'
        parentId='area-1'
        pageDataForEdit={makeClimb({
          type: { bouldering: true, sport: true },
          length: 0,
          fa: ''
        })}
      />
    )
    expect(screen.getByRole('textbox', { name: 'YDS Grade' })).toBeInTheDocument()
  })

  it('enables submit without dirty edits when alwaysEnableSubmit is set', async () => {
    render(
      <SidebarNav
        uuid='climb-1'
        parentId='area-1'
        alwaysEnableSubmit
        pageDataForEdit={makeClimb({
          length: null,
          fa: null
        })}
      />
    )

    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeEnabled()
    fireEvent.click(save)
    await waitFor(() => {
      expect(mockUpdateClimbCmd).toHaveBeenCalledWith({
        parentId: 'area-1',
        changes: [{ id: 'climb-1' }]
      })
    })
  })
})
