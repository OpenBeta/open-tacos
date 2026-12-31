import { renderHook, act } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import { useDropzone } from 'react-dropzone'
import { useSession } from 'next-auth/react'
import { toast } from 'react-toastify'
import Compressor from 'compressorjs'
import { MediaFormat, TagTargetType } from '../../types'
import { uploadPhoto, deleteMediaFromStorage } from '../../userApi/media'
import usePhotoUploader, { mineTypeToEnum } from '../usePhotoUploader'

const mockAddMediaObjects = jest.fn()
const mockUpdatePublicProfile = jest.fn()
const mockInvalidateAncestorPages = jest.fn().mockResolvedValue(undefined)
const mockGalleryState = {
  setAvatarUrl: jest.fn(),
  setUploading: jest.fn(),
  uploading: false
}

jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}))

jest.mock('react-dropzone', () => ({
  useDropzone: jest.fn()
}))

jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warn: jest.fn()
  }
}))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

jest.mock('compressorjs', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation((file: File, options: any) => {
    options.success(file)
  })
}))

jest.mock('../../userApi/media', () => ({
  uploadPhoto: jest.fn(),
  deleteMediaFromStorage: jest.fn()
}))

jest.mock('../useMediaCmd', () => ({
  __esModule: true,
  default: () => ({
    addMediaObjectsCmd: mockAddMediaObjects
  }),
  invalidateAncestorPagesWithEntity: (...args: any[]) => mockInvalidateAncestorPages(...args)
}))

jest.mock('../useUserProfileCmd', () => ({
  __esModule: true,
  default: () => ({
    updatePublicProfileCmd: mockUpdatePublicProfile
  })
}))

jest.mock('../../stores/useUserGalleryStore', () => ({
  __esModule: true,
  useUserGalleryStore: (selector: (state: any) => any) => selector(mockGalleryState)
}))

const mockedUseRouter = useRouter as jest.Mock
const mockedUseDropzone = useDropzone as jest.Mock
const mockedUseSession = useSession as jest.Mock
const mockedToast = toast as unknown as { success: jest.Mock, error: jest.Mock, warn: jest.Mock }
const mockedCompressor = Compressor as unknown as jest.Mock
const mockedUploadPhoto = uploadPhoto as jest.Mock
const mockedDeleteFromStorage = deleteMediaFromStorage as jest.Mock

const refresh = jest.fn()

class MockFileReader {
  onabort: (() => void) | null = null
  onerror: (() => void) | null = null
  onload: ((event: any) => void) | null = null
  result: ArrayBuffer | null = null

  readAsArrayBuffer (_blob: Blob): void {
    this.result = new ArrayBuffer(8)
    setTimeout(() => this.onload?.({ target: this }), 0)
  }
}

class MockImage {
  naturalWidth = 800
  naturalHeight = 600
  onload: (() => void) | null = null
  onerror: (() => void) | null = null

  get src (): string {
    return 'blob:mock'
  }

  set src (_value: string) {
    setTimeout(() => this.onload?.(), 0)
  }
}

const originalFileReader = global.FileReader
const originalImage = global.Image
const originalCreateObjectURL = URL.createObjectURL

function makeFile (name: string, type = 'image/jpeg', size?: number): File {
  const file = new File(['image-bytes'], name, { type })
  if (size != null) {
    Object.defineProperty(file, 'size', { value: size })
  }
  return file
}

describe('usePhotoUploader', () => {
  let consoleErrorSpy: jest.SpyInstance
  let consoleWarnSpy: jest.SpyInstance

  beforeAll(() => {
    global.FileReader = MockFileReader as unknown as typeof FileReader
    global.Image = MockImage as unknown as typeof Image
    URL.createObjectURL = jest.fn(() => 'blob:mock')
  })

  afterAll(() => {
    global.FileReader = originalFileReader
    global.Image = originalImage
    URL.createObjectURL = originalCreateObjectURL
  })

  beforeEach(() => {
    jest.clearAllMocks()
    mockAddMediaObjects.mockReset()
    mockUpdatePublicProfile.mockReset().mockResolvedValue(true)
    mockInvalidateAncestorPages.mockReset().mockResolvedValue(undefined)
    mockGalleryState.setAvatarUrl.mockReset()
    mockGalleryState.setUploading.mockReset()
    mockGalleryState.uploading = false
    mockedUseRouter.mockReturnValue({ refresh })
    mockedUseSession.mockReturnValue({
      data: {
        accessToken: 'token-123',
        user: { metadata: { uuid: 'user-1' } }
      },
      status: 'authenticated'
    })
    mockedUploadPhoto.mockResolvedValue('https://cdn.example.com/photo.jpg')
    mockedDeleteFromStorage.mockResolvedValue(undefined)
    mockedCompressor.mockReset().mockImplementation((file: File, options: any) => {
      options.success(file)
    })
    mockedUseDropzone.mockReset().mockImplementation(() => ({
      getRootProps: (props: any = {}) => ({ ...props, 'data-testid': 'dropzone' }),
      getInputProps: () => ({ 'data-testid': 'file-input' }),
      open: jest.fn()
    }))
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
    consoleWarnSpy.mockRestore()
  })

  function dropOptions (): any {
    return mockedUseDropzone.mock.calls[0][0]
  }

  it('maps supported media types to MediaFormat and rejects unsupported types', () => {
    expect(mineTypeToEnum('image/jpeg')).toBe(MediaFormat.jpg)
    expect(mineTypeToEnum('image/png')).toBe(MediaFormat.png)
    expect(mineTypeToEnum('image/webp')).toBe(MediaFormat.webp)
    expect(mineTypeToEnum('image/avif')).toBe(MediaFormat.avif)
    expect(() => mineTypeToEnum('image/gif')).toThrow('Unsupported media typeimage/gif')
  })

  it('returns dropzone helpers configured for photo uploads', () => {
    const { result } = renderHook(() => usePhotoUploader({}))

    expect(result.current.getRootProps({ id: 'root' })).toEqual({
      id: 'root',
      'data-testid': 'dropzone'
    })
    expect(result.current.getInputProps()).toEqual({ 'data-testid': 'file-input' })
    expect(typeof result.current.openFileDialog).toBe('function')

    const options = dropOptions()
    expect(options).toEqual(expect.objectContaining({
      multiple: true,
      maxFiles: 40,
      noClick: false
    }))
    expect(Object.keys(options.accept)).toEqual(expect.arrayContaining([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif'
    ]))
  })

  it('uploads a photo, creates media records and updates upload state', async () => {
    const media = { id: 'media-1', mediaUrl: 'https://cdn.example.com/photo.jpg' }
    mockAddMediaObjects.mockResolvedValue([media])
    const file = makeFile('photo.jpg')

    renderHook(() => usePhotoUploader({}))
    await dropOptions().onDrop([file], [])

    expect(mockGalleryState.setUploading).toHaveBeenNthCalledWith(1, true)
    expect(mockGalleryState.setUploading).toHaveBeenLastCalledWith(false)
    expect(mockedUploadPhoto).toHaveBeenCalledWith('photo.jpg', expect.any(ArrayBuffer))
    expect(mockAddMediaObjects).toHaveBeenCalledWith([
      {
        userUuid: 'user-1',
        mediaUrl: 'https://cdn.example.com/photo.jpg',
        format: MediaFormat.jpg,
        width: 800,
        height: 600,
        size: file.size
      }
    ], 'token-123')
    expect(mockedToast.success).toHaveBeenCalledWith('Uploaded!')
    expect(mockedDeleteFromStorage).not.toHaveBeenCalled()
  })

  it('deletes the uploaded file when media creation fails', async () => {
    mockAddMediaObjects.mockResolvedValue(null)
    const file = makeFile('photo.png', 'image/png')

    renderHook(() => usePhotoUploader({}))
    await dropOptions().onDrop([file], [])

    expect(mockedDeleteFromStorage).toHaveBeenCalledWith('https://cdn.example.com/photo.jpg')
    expect(mockedToast.error).toHaveBeenCalledWith('Error uploading photos.  Please try again.')
    expect(mockedToast.success).not.toHaveBeenCalled()
  })

  it('supports profile photo uploads by updating the avatar and profile', async () => {
    const media = { id: 'media-1', mediaUrl: 'https://cdn.example.com/photo.jpg' }
    mockAddMediaObjects.mockResolvedValue([media])
    const file = makeFile('avatar.jpg')

    renderHook(() => usePhotoUploader({ isProfilePhoto: true }))
    await dropOptions().onDrop([file], [])

    expect(mockUpdatePublicProfile).toHaveBeenCalledWith({
      userUuid: 'user-1',
      avatar: 'https://cdn.example.com/photo.jpg'
    })
    expect(mockGalleryState.setAvatarUrl).toHaveBeenCalledWith('https://cdn.example.com/photo.jpg')
    expect(refresh).not.toHaveBeenCalled()
  })

  it('tags climb media and invalidates ancestor pages', async () => {
    const media = {
      id: 'media-1',
      entityTags: [
        { targetId: 'climb-1', type: TagTargetType.climb, ancestors: 'anc-1,anc-2' }
      ]
    }
    mockAddMediaObjects.mockResolvedValue([media])
    const file = makeFile('climb.jpg')

    renderHook(() => usePhotoUploader({ tagType: TagTargetType.climb, uuid: 'climb-1' }))
    await dropOptions().onDrop([file], [])

    expect(mockAddMediaObjects).toHaveBeenCalledWith([
      expect.objectContaining({
        entityTag: { entityId: 'climb-1', entityType: TagTargetType.climb }
      })
    ], 'token-123')
    expect(mockInvalidateAncestorPages).toHaveBeenCalledWith({
      entityId: 'climb-1',
      entityType: TagTargetType.climb,
      ancestorList: ['anc-1', 'anc-2']
    })
    expect(refresh).toHaveBeenCalled()
  })

  it('waits for cache invalidation before refreshing after a tagged upload', async () => {
    const media = {
      id: 'media-1',
      entityTags: [
        { targetId: 'climb-1', type: TagTargetType.climb, ancestors: 'anc-1' }
      ]
    }
    mockAddMediaObjects.mockResolvedValue([media])
    let resolveInvalidation!: () => void
    let signalInvalidationStarted!: () => void
    const invalidationStarted = new Promise<void>(resolve => {
      signalInvalidationStarted = resolve
    })
    mockInvalidateAncestorPages.mockImplementation(async () => await new Promise<void>(resolve => {
      resolveInvalidation = resolve
      signalInvalidationStarted()
    }))

    renderHook(() => usePhotoUploader({ tagType: TagTargetType.climb, uuid: 'climb-1' }))
    const uploadPromise = dropOptions().onDrop([makeFile('climb.jpg')], [])

    await invalidationStarted

    expect(refresh).not.toHaveBeenCalled()
    resolveInvalidation()
    await uploadPromise
    expect(refresh).toHaveBeenCalled()
  })

  it('rejects files over 30MB without uploading', async () => {
    const file = makeFile('huge.jpg', 'image/jpeg', 30 * 1024 * 1024)

    renderHook(() => usePhotoUploader({}))
    await dropOptions().onDrop([file], [])

    expect(mockedToast.warn).toHaveBeenCalledWith(
      '¡Ay, caramba! one of your photos is too cruxy (please reduce the size to 30MB or under)'
    )
    expect(mockedUploadPhoto).not.toHaveBeenCalled()
    expect(mockedToast.error).toHaveBeenCalledWith('Error uploading photos.  Please try again.')
  })

  it('compresses files over 11MB before uploading', async () => {
    const media = { id: 'media-1' }
    mockAddMediaObjects.mockResolvedValue([media])
    const file = makeFile('large.jpg', 'image/jpeg', 12 * 1024 * 1024)

    renderHook(() => usePhotoUploader({}))
    await dropOptions().onDrop([file], [])

    expect(mockedCompressor).toHaveBeenCalledWith(file, expect.objectContaining({ quality: 0.9 }))
    expect(mockedUploadPhoto).toHaveBeenCalled()
    expect(mockedToast.success).toHaveBeenCalledWith('Uploaded!')
  })

  it('fails without uploading when the session is unauthenticated', async () => {
    mockedUseSession.mockReturnValue({ data: null, status: 'unauthenticated' })
    const file = makeFile('photo.jpg')

    renderHook(() => usePhotoUploader({}))
    await dropOptions().onDrop([file], [])

    expect(mockedUploadPhoto).not.toHaveBeenCalled()
    expect(mockedToast.error).toHaveBeenCalledWith('Error uploading photos.  Please try again.')
  })

  it('logs rejected files and disables noClick while uploading', async () => {
    mockGalleryState.uploading = true
    renderHook(() => usePhotoUploader({}))

    expect(dropOptions().noClick).toBe(true)
    await dropOptions().onDrop([], [{ file: makeFile('bad.txt', 'text/plain'), errors: [{ code: 'file-invalid-type', message: 'bad type' }] }])

    expect(consoleWarnSpy).toHaveBeenCalled()
    expect(mockedToast.success).toHaveBeenCalledWith('Uploaded!')
    expect(mockedDeleteFromStorage).not.toHaveBeenCalled()
  })

  describe('promptForDescription', () => {
    it('waits for confirmation and sends the trimmed description to the API', async () => {
      const media = { id: 'media-1', mediaUrl: 'https://cdn.example.com/photo.jpg' }
      mockAddMediaObjects.mockResolvedValue([media])
      const file = makeFile('photo.jpg')

      const { result } = renderHook(() => usePhotoUploader({ promptForDescription: true }))
      await act(async () => {
        await dropOptions().onDrop([file], [])
      })

      expect(result.current.pendingFiles).toEqual([file])
      expect(mockedUploadPhoto).not.toHaveBeenCalled()
      expect(mockGalleryState.setUploading).not.toHaveBeenCalled()

      await act(async () => {
        result.current.setUploadDescription('  South face  ')
      })
      await act(async () => {
        await result.current.confirmUpload()
      })

      expect(result.current.pendingFiles).toEqual([])
      expect(result.current.uploadDescription).toBe('')
      expect(mockedUploadPhoto).toHaveBeenCalledWith('photo.jpg', expect.any(ArrayBuffer))
      expect(mockAddMediaObjects).toHaveBeenCalledWith([
        expect.objectContaining({ description: 'South face', userUuid: 'user-1' })
      ], 'token-123')
      expect(mockedToast.success).toHaveBeenCalledWith('Uploaded!')
    })

    it('omits the description when left blank', async () => {
      mockAddMediaObjects.mockResolvedValue([{ id: 'media-1' }])
      const { result } = renderHook(() => usePhotoUploader({ promptForDescription: true }))

      await act(async () => {
        await dropOptions().onDrop([makeFile('photo.jpg')], [])
      })
      await act(async () => {
        result.current.setUploadDescription('   ')
      })
      await act(async () => {
        await result.current.confirmUpload()
      })

      const [mediaList] = mockAddMediaObjects.mock.calls[0]
      expect(mediaList[0]).not.toHaveProperty('description')
    })

    it('cancels pending uploads without calling the API', async () => {
      const { result } = renderHook(() => usePhotoUploader({ promptForDescription: true }))

      await act(async () => {
        await dropOptions().onDrop([makeFile('photo.jpg')], [])
      })
      expect(result.current.pendingFiles).toHaveLength(1)

      await act(async () => {
        result.current.cancelUpload()
      })

      expect(result.current.pendingFiles).toHaveLength(0)
      expect(result.current.uploadDescription).toBe('')
      expect(mockedUploadPhoto).not.toHaveBeenCalled()
      expect(mockAddMediaObjects).not.toHaveBeenCalled()
    })

    it('ignores empty drops and confirmUpload when nothing is pending', async () => {
      const { result } = renderHook(() => usePhotoUploader({ promptForDescription: true }))

      await act(async () => {
        await dropOptions().onDrop([], [])
      })
      expect(result.current.pendingFiles).toHaveLength(0)

      await act(async () => {
        await result.current.confirmUpload()
      })
      expect(mockedUploadPhoto).not.toHaveBeenCalled()
    })
  })
})
