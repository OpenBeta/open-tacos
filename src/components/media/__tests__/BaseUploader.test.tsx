import { fireEvent, render, screen } from '@testing-library/react'
import { useSession, signIn } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import usePhotoUploader from '../../../js/hooks/usePhotoUploader'
import { TagTargetType } from '../../../js/types'
import {
  BaseUploader,
  BaseProfilePhotoUploader,
  BaseUploaderWithNext13Context
} from '../BaseUploader'

const mockOpenFileDialog = jest.fn()
const mockGetRootProps = jest.fn((props: any = {}) => ({ ...props, 'data-testid': 'dropzone-root' }))
const mockGetInputProps = jest.fn(() => ({ 'data-testid': 'dropzone-input' }))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))

jest.mock('next/navigation', () => ({
  usePathname: jest.fn()
}))

const mockSetUploadDescription = jest.fn()
const mockConfirmUpload = jest.fn()
const mockCancelUpload = jest.fn()

const mockUploader = {
  getRootProps: mockGetRootProps,
  getInputProps: mockGetInputProps,
  openFileDialog: mockOpenFileDialog,
  pendingFiles: [] as File[],
  uploadDescription: '',
  setUploadDescription: mockSetUploadDescription,
  confirmUpload: mockConfirmUpload,
  cancelUpload: mockCancelUpload
}

jest.mock('../../../js/hooks/usePhotoUploader', () => ({
  __esModule: true,
  default: jest.fn(() => mockUploader)
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUsePathname = usePathname as jest.Mock
const mockedUsePhotoUploader = usePhotoUploader as jest.Mock

const VALID_UUID = '9e2f1c84-4c55-4f0c-a2b4-0e961b9d6f3a'

describe('BaseUploader', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUsePhotoUploader.mockImplementation(() => ({ ...mockUploader }))
    mockedSignIn.mockResolvedValue(undefined)
    mockedUsePathname.mockReturnValue('/climb/' + VALID_UUID)
  })

  it('redirects unauthenticated dropzone clicks to sign in', () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })

    render(
      <BaseUploader className='test-uploader' tagType={TagTargetType.climb} uuid={VALID_UUID}>
        <span>Upload photo</span>
      </BaseUploader>
    )

    expect(mockedUsePhotoUploader).toHaveBeenCalledWith({
      tagType: TagTargetType.climb,
      uuid: VALID_UUID,
      promptForDescription: true
    })
    expect(screen.getByText('Upload photo')).toBeInTheDocument()
    expect(screen.getByTestId('dropzone-input')).toBeInTheDocument()

    fireEvent.click(screen.getByTestId('dropzone-root'))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0')
  })

  it('leaves authenticated dropzone clicks alone', () => {
    mockedUseSession.mockReturnValue({ status: 'authenticated' })

    render(<BaseUploader className='test-uploader'><span>Upload photo</span></BaseUploader>)
    fireEvent.click(screen.getByTestId('dropzone-root'))

    expect(mockedSignIn).not.toHaveBeenCalled()
  })

  it('shows the upload dialog for pending files and wires confirm, cancel and description changes', () => {
    mockedUseSession.mockReturnValue({ status: 'authenticated' })
    const pendingFile = new File(['x'], 'crag.jpg', { type: 'image/jpeg' })
    mockedUsePhotoUploader.mockImplementation(() => ({
      ...mockUploader,
      pendingFiles: [pendingFile],
      uploadDescription: 'Initial text'
    }))

    render(<BaseUploader className='test-uploader'><span>Upload photo</span></BaseUploader>)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('crag.jpg')).toBeInTheDocument()
    const textarea = screen.getByLabelText('Description (optional)')
    expect(textarea).toHaveValue('Initial text')

    fireEvent.change(textarea, { target: { value: 'New text' } })
    expect(mockSetUploadDescription).toHaveBeenCalledWith('New text')

    fireEvent.click(screen.getByRole('button', { name: 'Upload' }))
    expect(mockConfirmUpload).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(mockCancelUpload).toHaveBeenCalledTimes(1)
  })

  it('opens the file dialog only for authenticated profile uploads', () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })
    const { rerender } = render(<BaseProfilePhotoUploader uuid={VALID_UUID} />)

    const button = screen.getByRole('button', { name: 'Edit photo' })
    fireEvent.click(button)
    expect(mockedSignIn).toHaveBeenCalledWith('auth0')
    expect(mockOpenFileDialog).not.toHaveBeenCalled()
    expect(mockedUsePhotoUploader).toHaveBeenCalledWith({
      uuid: VALID_UUID,
      isProfilePhoto: true
    })

    mockedUseSession.mockReturnValue({ status: 'authenticated' })
    rerender(<BaseProfilePhotoUploader uuid={VALID_UUID} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit photo' }))

    expect(mockOpenFileDialog).toHaveBeenCalledTimes(1)
  })
})

describe('BaseUploaderWithNext13Context', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseSession.mockReturnValue({ status: 'authenticated' })
  })

  it('strips climb context and renders the uploader', () => {
    mockedUsePathname.mockReturnValue(`/climb/${VALID_UUID}`)

    render(
      <BaseUploaderWithNext13Context className='climb-uploader'>
        <span>Add photo</span>
      </BaseUploaderWithNext13Context>
    )

    expect(screen.getByText('Add photo')).toBeInTheDocument()
    expect(mockedUsePhotoUploader).toHaveBeenCalledWith({
      tagType: 0,
      uuid: VALID_UUID,
      promptForDescription: true
    })
  })

  it('strips area context and renders the uploader', () => {
    mockedUsePathname.mockReturnValue(`/area/${VALID_UUID}`)

    render(<BaseUploaderWithNext13Context className='area-uploader'>Area photo</BaseUploaderWithNext13Context>)

    expect(mockedUsePhotoUploader).toHaveBeenCalledWith({
      tagType: 1,
      uuid: VALID_UUID,
      promptForDescription: true
    })
  })

  it('renders nothing for unsupported paths or invalid uuids', () => {
    mockedUsePathname.mockReturnValue(`/other/${VALID_UUID}`)
    const { container, rerender } = render(<BaseUploaderWithNext13Context className='x'>Photo</BaseUploaderWithNext13Context>)
    expect(container).toBeEmptyDOMElement()

    mockedUsePathname.mockReturnValue('/climb/not-a-uuid')
    rerender(<BaseUploaderWithNext13Context className='x'>Photo</BaseUploaderWithNext13Context>)
    expect(container).toBeEmptyDOMElement()
  })
})
