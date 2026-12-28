import { fireEvent, screen, within } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useRouter } from 'next/router'
import AreaTrigger from '../AreaEditTrigger'
import { useResponsive } from '../../../js/hooks'

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))
jest.mock('../../../js/hooks', () => ({
  useResponsive: jest.fn()
}))
jest.mock('../../ui/MobileDialog', () => ({
  MobileDialog: ({ open, onOpenChange, children }: any) => (
    <div data-testid='mobile-dialog' data-open={String(open)}>
      <button type='button' onClick={() => onOpenChange(false)}>Close Dialog</button>
      {children}
    </div>
  ),
  DialogContent: ({ title, children }: any) => (
    <div data-testid='dialog-content'>
      <h3>{title}</h3>
      {children}
    </div>
  )
}))
jest.mock('../../ui/DropdownMenu', () => ({
  DropdownMenu: ({ children }: any) => <div data-testid='dropdown-menu'>{children}</div>,
  DropdownTrigger: ({ children, className }: any) => <button type='button' className={className}>{children}</button>,
  DropdownContent: ({ align, children }: any) => (
    <div data-testid='dropdown-content' data-align={align}>{children}</div>
  ),
  DropdownItem: ({ text, onSelect, disabled, icon }: any) => (
    <button type='button' disabled={disabled} onClick={onSelect}>
      {icon}{text}
    </button>
  ),
  DropdownSeparator: () => <hr />
}))
jest.mock('../AddChildAreaForm', () => ({
  __esModule: true,
  default: ({ parentName, parentUuid, onSuccess }: any) => (
    <button
      type='button'
      data-testid='add-child-form'
      data-parent={parentName}
      data-parent-uuid={parentUuid}
      onClick={onSuccess}
    >
      Add Child
    </button>
  )
}))
jest.mock('../EditAreaForm', () => ({
  __esModule: true,
  default: ({ areaName, formRef, uuid }: any) => (
    <button
      type='button'
      data-testid='edit-area-form'
      data-uuid={uuid}
      onClick={() => { if (formRef != null) formRef.current = 1 }}
    >
      Edit {areaName}
    </button>
  )
}))
jest.mock('../RecentChangeHistory', () => ({
  __esModule: true,
  default: ({ history }: any) => (
    <div data-testid='change-history'>History count: {history.length}</div>
  )
}))

const mockedUseRouter = useRouter as jest.Mock
const mockedUseResponsive = useResponsive as jest.Mock
const mockReload = jest.fn()
const mockPush = jest.fn()

const areaProps: any = {
  uuid: 'area-1',
  areaName: 'Yosemite',
  history: [{ id: 'h1' }, { id: 'h2' }]
}

function findDialog (title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title })
  return heading.closest('[data-testid="mobile-dialog"]') as HTMLElement
}

describe('AreaEditTrigger', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseRouter.mockReturnValue({ reload: mockReload, push: mockPush })
    mockedUseResponsive.mockReturnValue({ isMobile: true, isTablet: false, isDesktop: false })
  })

  it('renders menu actions and dialogs with mobile alignment', () => {
    render(<AreaTrigger {...areaProps} />)

    expect(screen.getByRole('button', { name: /^Edit$/ })).toBeInTheDocument()
    expect(screen.getByTestId('dropdown-content')).toHaveAttribute('data-align', 'center')
    expect(screen.getByRole('button', { name: 'Change history (2)' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Quick Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add new area' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Advanced Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()

    expect(findDialog('Edit area')).toHaveAttribute('data-open', 'false')
    expect(findDialog('Add new child area')).toHaveAttribute('data-open', 'false')
    expect(findDialog('Change history')).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('change-history')).toHaveTextContent('History count: 2')
  })

  it('uses end alignment on desktop', () => {
    mockedUseResponsive.mockReturnValue({ isMobile: false, isTablet: false, isDesktop: true })
    render(<AreaTrigger {...areaProps} />)
    expect(screen.getByTestId('dropdown-content')).toHaveAttribute('data-align', 'end')
  })

  it('opens quick edit and reloads when edits were submitted', () => {
    render(<AreaTrigger {...areaProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Quick Edit' }))
    const editDialog = findDialog('Edit area')
    expect(editDialog).toHaveAttribute('data-open', 'true')
    expect(within(editDialog).getByTestId('edit-area-form')).toHaveAttribute('data-uuid', 'area-1')

    fireEvent.click(within(editDialog).getByTestId('edit-area-form'))
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Close Dialog' }))
    expect(editDialog).toHaveAttribute('data-open', 'false')
    expect(mockReload).toHaveBeenCalledTimes(1)
  })

  it('does not reload when quick edit closes without edits', () => {
    render(<AreaTrigger {...areaProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quick Edit' }))
    const editDialog = findDialog('Edit area')
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Close Dialog' }))
    expect(mockReload).not.toHaveBeenCalled()
  })

  it('opens add child area dialog and reloads after a successful add', () => {
    render(<AreaTrigger {...areaProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Add new area' }))
    const addDialog = findDialog('Add new child area')
    expect(addDialog).toHaveAttribute('data-open', 'true')
    const addForm = within(addDialog).getByTestId('add-child-form')
    expect(addForm).toHaveAttribute('data-parent', 'Yosemite')
    expect(addForm).toHaveAttribute('data-parent-uuid', 'area-1')

    fireEvent.click(addForm)
    fireEvent.click(within(addDialog).getByRole('button', { name: 'Close Dialog' }))
    expect(mockReload).toHaveBeenCalledTimes(1)
  })

  it('does not reload add dialog when closed without changes', () => {
    render(<AreaTrigger {...areaProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add new area' }))
    const addDialog = findDialog('Add new child area')
    fireEvent.click(within(addDialog).getByRole('button', { name: 'Close Dialog' }))
    expect(mockReload).not.toHaveBeenCalled()
  })

  it('opens change history dialog and disables it when empty', () => {
    const { rerender } = render(<AreaTrigger {...areaProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change history (2)' }))
    expect(findDialog('Change history')).toHaveAttribute('data-open', 'true')

    rerender(<AreaTrigger {...areaProps} history={[]} />)
    expect(screen.getByRole('button', { name: 'Change history (0)' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Change history (0)' }))
    expect(screen.getByTestId('change-history')).toHaveTextContent('History count: 0')
  })

  it('navigates to advanced edit crag page', () => {
    render(<AreaTrigger {...areaProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Advanced Edit' }))
    expect(mockPush).toHaveBeenCalledWith('/crag/area-1')
  })

  it('keeps menu unchanged on cancel', () => {
    render(<AreaTrigger {...areaProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(findDialog('Edit area')).toHaveAttribute('data-open', 'false')
    expect(mockReload).not.toHaveBeenCalled()
  })
})
