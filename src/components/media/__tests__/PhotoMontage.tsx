import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import type PhotoMontageType from '../PhotoMontage'
import { mediaList } from './data'

let PhotoMontage: typeof PhotoMontageType

let mockIsMobile = false

jest.mock('../../../js/hooks/useResponsive', () => ({
  __esModule: true,
  default: () => ({ isMobile: mockIsMobile, isDesktop: !mockIsMobile, isTablet: false })
}))

jest.mock('../BaseUploader', () => ({
  __esModule: true,
  BaseUploaderWithNext13Context: () => <div />
}))

describe('PhotoMontage tests', () => {
  beforeAll(async () => {
    // why async import?  see https://github.com/facebook/jest/issues/10025#issuecomment-716789840
    const module = await import('../PhotoMontage')
    PhotoMontage = module.default
  })

  beforeEach(() => {
    mockIsMobile = false
  })

  test('links a Spanish photo count to the same gallery', () => {
    render(<PhotoMontage photoList={mediaList.slice(0, 5)} totalPhotos={8} entityUuid='area-1' entityType='area' />, 'es')
    expect(screen.getByRole('link', { name: 'Ver 8 fotos en la galería' })).toHaveAttribute('href', '/es/gallery/area-1?type=area')
  })

  test('PhotoMontage can render 1 photo', async () => {
    const { container } = render(<PhotoMontage photoList={mediaList.slice(0, 1)} />)
    const elements = container.querySelectorAll<HTMLImageElement>('img')
    expect(elements.length).toBe(1)
    expect(elements[0].src).toMatch(encodeURIComponent(mediaList[0].mediaUrl))
  })

  test('PhotoMontage always renders 2 photos when provided with a list of 2 to 4', async () => {
    const { container } = render(<PhotoMontage photoList={mediaList.slice(0, 3)} />)
    const elements = container.querySelectorAll<HTMLImageElement>('img')
    expect(elements.length).toBe(2) // should be 2
  })

  test('PhotoMontage always renders 5 photos when provided with a list > 5', async () => {
    const { container } = render(<PhotoMontage photoList={mediaList} />)
    const elements = container.querySelectorAll<HTMLImageElement>('img')
    expect(elements.length).toBe(5) // should be 5
  })

  test('PhotoMontage shows totalPhotos when given a truncated preview', async () => {
    const { container } = render(
      <PhotoMontage
        photoList={mediaList.slice(0, 5)}
        totalPhotos={3261}
        entityUuid='area-1'
        entityType='area'
      />
    )
    const elements = container.querySelectorAll<HTMLImageElement>('img')
    expect(elements.length).toBe(5)
    const galleryLink = screen.getByRole('link', { name: /See 3,261 photos in gallery/ })
    expect(galleryLink).toHaveAttribute('href', '/gallery/area-1?type=area')
  })

  test('PhotoMontage shows totalPhotos in the mobile gallery link', async () => {
    mockIsMobile = true
    render(
      <PhotoMontage
        photoList={mediaList.slice(0, 5)}
        totalPhotos={3261}
        entityUuid='area-1'
        entityType='area'
      />
    )
    const galleryLink = await screen.findByRole('link', { name: /See all 3,261 photos/ })
    expect(galleryLink).toHaveAttribute('href', '/gallery/area-1?type=area')
  })
})
