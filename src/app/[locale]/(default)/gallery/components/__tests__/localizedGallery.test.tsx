import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl } from '@/tests/renderWithIntl'
import { MediaFormat, type MediaWithTags } from '@/js/types'
import type { GalleryData } from '../../util/galleryUtils'
import { downloadPhoto } from '../../util/downloadPhoto'
import ModalSidebar from '../ModalSidebar'
import GalleryModalOpener from '../GalleryModalOpener'
import ThumbnailStrip from '../ThumbnailStrip'

const mockPush = jest.fn()
const mockReplace = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace })
}))
jest.mock('../../../../../../components/media/TagList', () => () => null)
jest.mock('../../../../../../components/media/BaseUploader', () => ({
  BaseUploader: ({ children }: React.PropsWithChildren) => <div>{children}</div>
}))
jest.mock('../../util/downloadPhoto', () => ({ downloadPhoto: jest.fn() }))

const photos: MediaWithTags[] = ['a', 'b', 'c'].map(id => ({
  id,
  mediaUrl: '/' + id + '.jpg',
  username: 'nico',
  entityTags: [],
  width: 80,
  height: 80,
  format: MediaFormat.jpg,
  size: 1000,
  uploadTime: new Date(0)
}))
const area: GalleryData = { type: 'area', uuid: 'xyz', name: 'Smith Rock', slug: 'smith-rock', mediaList: photos }

beforeEach(() => { jest.clearAllMocks() })

it('preserves the locale and gallery identity when opening and selecting photos', () => {
  const view = renderWithIntl(<GalleryModalOpener uuid='xyz' type='area' />, 'es')
  expect(mockPush).not.toHaveBeenCalled()
  view.rerender(<GalleryModalOpener uuid='xyz' type='area' photoId='b' />)
  expect(mockPush).toHaveBeenCalledWith('/es/gallery/xyz/modal/b?type=area')
  view.rerender(<ThumbnailStrip photos={photos} uuid='xyz' entityType='area' currentIndex={1} />)
  expect(screen.getByAltText('Miniatura 2')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Ver foto 3' }))
  expect(mockReplace).toHaveBeenCalledWith('/es/gallery/xyz/modal/c?type=area')
})

it('localizes gallery controls and preserves names, paths and download data', () => {
  renderWithIntl(
    <ModalSidebar
      currentPhoto={photos[1]} currentIndex={1} totalPhotos={3} entityData={area}
      prevPhoto={photos[0]} nextPhoto={photos[2]} uuid='xyz' entityType='area'
    />, 'es'
  )
  expect(screen.getByText('Foto 2 de 3')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Smith Rock/ })).toHaveAttribute('href', '/es/area/xyz/smith-rock')
  expect(screen.getByRole('link', { name: 'nico' })).toHaveAttribute('href', '/es/u/nico')
  fireEvent.click(screen.getByRole('button', { name: 'Ver foto anterior (1 de 3)' }))
  expect(mockReplace).toHaveBeenCalledWith('/es/gallery/xyz/modal/a?type=area')
  fireEvent.click(screen.getByRole('button', { name: 'Ver foto siguiente (3 de 3)' }))
  expect(mockReplace).toHaveBeenCalledWith('/es/gallery/xyz/modal/c?type=area')
  fireEvent.click(screen.getByRole('button', { name: 'Descargar foto' }))
  expect(downloadPhoto).toHaveBeenCalledWith('/b.jpg', 'photo-2.jpg')
})
