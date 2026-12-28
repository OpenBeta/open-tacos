import { fireEvent, render, screen } from '@testing-library/react'
import CreateUpdateModal from '../CreateUpdateModal'

jest.mock('../../ui/MobileDialog', () => ({
  MobileDialog: ({ open, onOpenChange, children }: any) =>
    open === true ? <div data-testid='mobile-dialog' onClick={() => onOpenChange(false)}>{children}</div> : null,
  DialogContent: ({ children, onInteractOutside }: any) =>
    <div data-testid='dialog-content' onClick={() => onInteractOutside?.()}>{children}</div>
}))

describe('CreateUpdateModal', () => {
  it('renders content when open and closes via dialog callbacks', () => {
    const setOpen = jest.fn()

    render(
      <CreateUpdateModal
        isOpen
        setOpen={setOpen}
        contentContainer={<div>Modal content</div>}
      />
    )

    expect(screen.getByTestId('mobile-dialog')).toBeInTheDocument()
    expect(screen.getByText('Modal content')).toBeInTheDocument()

    fireEvent.click(screen.getByTestId('mobile-dialog'))
    expect(setOpen).toHaveBeenCalledWith(false)

    setOpen.mockClear()
    fireEvent.click(screen.getByTestId('dialog-content'))
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  it('does not render content when closed', () => {
    render(
      <CreateUpdateModal
        isOpen={false}
        setOpen={jest.fn()}
        contentContainer={<div>Hidden content</div>}
      />
    )

    expect(screen.queryByText('Hidden content')).not.toBeInTheDocument()
  })
})
