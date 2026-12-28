import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { toast } from 'react-toastify'
import { DialogTrigger } from '../../ui/MobileDialog'
import {
  AddAreaTrigger,
  AddAreaTriggerButtonMd,
  AddAreaTriggerButtonSm,
  DeleteAreaTrigger,
  DeleteAreaTriggerButtonSm
} from '../Triggers'

jest.mock('../../ui/MobileDialog', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const DialogContext = React.createContext<((open: boolean) => void) | undefined>(undefined)
  const MobileDialog = ({ open, onOpenChange, children }: any): any =>
    React.createElement(
      DialogContext.Provider,
      { value: onOpenChange },
      React.createElement(
        'div',
        { 'data-testid': 'mobile-dialog', 'data-open': String(open ?? false) },
        React.createElement(
          'button',
          { type: 'button', 'data-testid': 'close-dialog', onClick: () => onOpenChange?.(false) },
          'Close'
        ),
        children
      )
    )
  const DialogTrigger = React.forwardRef<any, any>((props, ref) => {
    const onOpenChange = React.useContext(DialogContext)
    const { children, asChild, ...rest } = props
    const handleClick = (event: any): void => {
      rest.onClick?.(event)
      onOpenChange?.(true)
    }
    if (asChild === true && React.isValidElement(children)) {
      return React.cloneElement(children as any, { ...rest, ref, onClick: handleClick })
    }
    return React.createElement('button', { ...rest, type: 'button', ref, onClick: handleClick }, children)
  })
  const DialogContent = ({ title, children }: any): any =>
    React.createElement('div', { 'data-testid': 'dialog-content' }, React.createElement('h3', null, title), children)
  return {
    __esModule: true,
    MobileDialog,
    DialogTrigger,
    DialogContent
  }
})
jest.mock('../DeleteAreaAndClimbForm', () => ({
  __esModule: true,
  default: (props: any) => (
    <button
      type='button'
      data-testid='delete-form'
      data-name={props.name}
      data-uuid={props.uuid}
      data-parent-uuid={props.parentUuid}
      data-return={String(props.returnToParentPageAfterDelete)}
      onClick={props.onSuccess}
    >
      Confirm Delete {props.name}
    </button>
  )
}))
jest.mock('../AddChildAreaForm', () => ({
  __esModule: true,
  default: ({ parentName, parentUuid, onSuccess }: any) => (
    <button
      type='button'
      data-testid='add-area-form'
      data-parent-name={parentName}
      data-parent-uuid={parentUuid}
      onClick={onSuccess}
    >
      Add Area Form
    </button>
  )
}))
jest.mock('../../ui/Tooltip', () => ({
  __esModule: true,
  default: ({ children, content, enabled }: any) => (
    <div data-testid='tooltip' data-enabled={String(enabled)}>
      <span>{content}</span>
      {children}
    </div>
  )
}))
jest.mock('react-toastify', () => ({
  toast: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  }
}))

const mockedToast = toast as unknown as { info: jest.Mock }

describe('edit Triggers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('opens delete area dialog with custom trigger and handles success', () => {
    const onSuccess = jest.fn()
    render(
      <DeleteAreaTrigger
        areaName='Yosemite'
        areaUuid='area-1'
        parentUuid='parent-1'
        returnToParentPageAfterDelete
        onSuccess={onSuccess}
      >
        <DialogTrigger asChild>
          <button type='button'>Custom Delete Trigger</button>
        </DialogTrigger>
      </DeleteAreaTrigger>
    )

    const dialog = screen.getByTestId('mobile-dialog')
    expect(dialog).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('delete-form')).toHaveAttribute('data-name', 'Yosemite')
    expect(screen.getByTestId('delete-form')).toHaveAttribute('data-uuid', 'area-1')
    expect(screen.getByTestId('delete-form')).toHaveAttribute('data-parent-uuid', 'parent-1')
    expect(screen.getByTestId('delete-form')).toHaveAttribute('data-return', 'true')
    expect(screen.getByText('Delete area')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Custom Delete Trigger' }))
    expect(dialog).toHaveAttribute('data-open', 'true')

    fireEvent.click(screen.getByTestId('delete-form'))
    expect(dialog).toHaveAttribute('data-open', 'false')
    expect(mockedToast.info).toHaveBeenCalledWith("Area 'Yosemite' deleted.")
    expect(onSuccess).toHaveBeenCalled()
  })

  it('renders default delete trigger when no custom children are given', () => {
    render(
      <DeleteAreaTrigger
        areaName='Boulder'
        areaUuid='area-2'
        parentUuid='parent-1'
        disabled
      />
    )
    const trigger = screen.getByRole('button', { name: 'Delete' })
    expect(trigger).toBeDisabled()
    expect(screen.queryByText('Custom Delete Trigger')).not.toBeInTheDocument()
  })

  it('renders small delete trigger states with and without tooltip', () => {
    const { container, rerender } = render(<DeleteAreaTriggerButtonSm disabled />)
    expect(screen.getByTestId('tooltip')).toHaveAttribute('data-enabled', 'true')
    expect(screen.getByText('Please delete child areas or climbs first.')).toBeInTheDocument()
    expect(container.querySelector('.btn-disabled')).toBeInTheDocument()

    rerender(
      <DeleteAreaTriggerButtonSm disabled={false} />
    )
    expect(screen.queryByTestId('tooltip')).not.toBeInTheDocument()
    const button = container.querySelector('button.z-50')
    expect(button).toBeInTheDocument()
    expect(button).toHaveAttribute('data-no-dnd', 'true')
  })

  it('opens add area dialog and only calls onSuccess when closed after changes', () => {
    const onSuccess = jest.fn()
    render(
      <AddAreaTrigger parentName='Yosemite' parentUuid='parent-1' onSuccess={onSuccess}>
        <button type='button'>Open Add Dialog</button>
      </AddAreaTrigger>
    )

    expect(screen.getByText('Add area')).toBeInTheDocument()
    expect(screen.getByTestId('add-area-form')).toHaveAttribute('data-parent-name', 'Yosemite')
    expect(screen.getByTestId('add-area-form')).toHaveAttribute('data-parent-uuid', 'parent-1')

    fireEvent.click(screen.getByTestId('close-dialog'))
    expect(onSuccess).not.toHaveBeenCalled()

    fireEvent.click(screen.getByTestId('add-area-form'))
    fireEvent.click(screen.getByTestId('close-dialog'))
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  it('renders default add area trigger and trigger buttons', () => {
    const { container, rerender } = render(
      <AddAreaTrigger parentName='Yosemite' parentUuid='parent-1' />
    )
    expect(screen.getByText('Add New Area')).toBeInTheDocument()
    expect(screen.getByTestId('dialog-content')).toBeInTheDocument()

    rerender(<AddAreaTriggerButtonMd />)
    expect(screen.getByText('New Area')).toBeInTheDocument()
    expect(container.querySelector('[data-no-dnd="true"]')).toBeInTheDocument()

    rerender(<AddAreaTriggerButtonSm />)
    expect(container.querySelector('button.btn-square')).toBeInTheDocument()
  })
})
