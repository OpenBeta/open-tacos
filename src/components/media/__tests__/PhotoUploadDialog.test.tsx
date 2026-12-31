import { render, screen, fireEvent } from '@testing-library/react'
import PhotoUploadDialog from '../PhotoUploadDialog'

const makeFile = (name: string): File => new File(['image-bytes'], name, { type: 'image/jpeg' })

const defaultProps = {
  files: [] as File[],
  description: '',
  onDescriptionChange: jest.fn(),
  onConfirm: jest.fn(),
  onCancel: jest.fn()
}

describe('<PhotoUploadDialog />', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders nothing when there are no pending files', () => {
    const { container } = render(<PhotoUploadDialog {...defaultProps} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows a single pending file with an optional description field', () => {
    render(<PhotoUploadDialog {...defaultProps} files={[makeFile('crag.jpg')]} />)

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('heading', { name: 'Upload photo' })).toBeInTheDocument()
    expect(screen.getByText('crag.jpg')).toBeInTheDocument()
    expect(screen.getByLabelText('Description (optional)')).toBeInTheDocument()
    expect(screen.queryByText(/added to all/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument()
  })

  it('describes how the description applies to multiple files and truncates long file lists', () => {
    const files = ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg', 'f.jpg', 'g.jpg'].map(makeFile)
    render(<PhotoUploadDialog {...defaultProps} files={files} />)

    expect(screen.getByRole('heading', { name: 'Upload 7 photos' })).toBeInTheDocument()
    expect(screen.getByText('a.jpg')).toBeInTheDocument()
    expect(screen.getByText('e.jpg')).toBeInTheDocument()
    expect(screen.queryByText('f.jpg')).not.toBeInTheDocument()
    expect(screen.getByText('+2 more photos')).toBeInTheDocument()
    expect(screen.getByText('This description will be added to all 7 photos.')).toBeInTheDocument()
  })

  it('calls onDescriptionChange when the description changes', () => {
    const onDescriptionChange = jest.fn()
    render(
      <PhotoUploadDialog
        {...defaultProps}
        files={[makeFile('crag.jpg')]}
        onDescriptionChange={onDescriptionChange}
      />
    )

    fireEvent.change(screen.getByLabelText('Description (optional)'), { target: { value: 'South face' } })
    expect(onDescriptionChange).toHaveBeenCalledWith('South face')
  })

  it('confirms and cancels via the buttons', () => {
    const onConfirm = jest.fn()
    const onCancel = jest.fn()
    render(
      <PhotoUploadDialog
        {...defaultProps}
        files={[makeFile('crag.jpg')]}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Upload' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('cancels on overlay click and Escape but not on clicks inside the dialog', () => {
    const onCancel = jest.fn()
    render(
      <PhotoUploadDialog
        {...defaultProps}
        files={[makeFile('crag.jpg')]}
        onCancel={onCancel}
      />
    )

    fireEvent.click(screen.getByRole('dialog'))
    expect(onCancel).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('presentation'))
    expect(onCancel).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(2)
  })
})
