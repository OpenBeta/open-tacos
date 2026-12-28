import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { AreaAndClimbPageActions, AreaPageActionsSkeleton } from '../../../app/[locale]/(default)/components/AreaAndClimb/AreaAndClimbPageActions'
import { TagTargetType } from '../../../js/types'

jest.mock('../../../app/[locale]/(default)/components/SharePageURLButton', () => ({
  SharePageURLButton: ({ path, name }: any) => (
    <button data-testid='share-button' data-path={path} data-name={name}>Share</button>
  )
}))
jest.mock('../../media/PhotoUploadButtons', () => ({
  UploadPhotoButton: () => <button type='button'>Upload Photo</button>
}))

describe('AreaAndClimbPageActions', () => {
  it('renders area edit, upload, map and share actions with polygon query', () => {
    const polygon = [[0, 0], [1, 0], [1, 1], [0, 0]]
    const area: any = {
      metadata: {
        bbox: [-120, 37, -119, 38],
        polygon
      }
    }
    render(
      <AreaAndClimbPageActions
        uuid='area-1'
        name='Yosemite Valley'
        targetType={TagTargetType.area}
        parentUuid='parent-1'
        area={area}
      />
    )

    expect(screen.getByRole('link', { name: /Edit/ })).toHaveAttribute('href', '/editArea/area-1/general')
    expect(screen.getByRole('button', { name: 'Upload Photo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Map/ })).toHaveAttribute(
      'href',
      `/maps?areaId=area-1&bbox=-120,37,-119,38&polygon=${encodeURIComponent(JSON.stringify(polygon))}`
    )
    expect(screen.getByTestId('share-button')).toHaveAttribute('data-path', '/area/area-1')
    expect(screen.getByTestId('share-button')).toHaveAttribute('data-name', 'Yosemite Valley')
  })

  it('renders climb edit action and map link using parent uuid', () => {
    const area: any = {
      metadata: {
        bbox: '1,2,3,4'
      }
    }
    render(
      <AreaAndClimbPageActions
        uuid='climb-1'
        name='Regular Northwest Face'
        targetType={TagTargetType.climb}
        parentUuid='area-1'
        area={area}
      />
    )

    expect(screen.getByRole('link', { name: /Edit/ })).toHaveAttribute('href', '/editClimb/climb-1')
    expect(screen.getByRole('link', { name: /Map/ })).toHaveAttribute('href', '/maps?areaId=area-1&bbox=1,2,3,4')
    expect(screen.getByTestId('share-button')).toHaveAttribute('data-path', '/climb/climb-1')
    expect(screen.getByTestId('share-button')).toHaveAttribute('data-name', 'Regular Northwest Face')
  })

  it('handles missing area metadata and renders skeleton', () => {
    const { rerender, container } = render(
      <AreaAndClimbPageActions
        uuid='climb-1'
        name='Climb'
        targetType={TagTargetType.climb}
        parentUuid='parent-1'
        area={{ metadata: {} } as any}
      />
    )
    expect(screen.getByRole('link', { name: /Map/ })).toHaveAttribute('href', '/maps?areaId=parent-1&bbox=')

    rerender(<AreaPageActionsSkeleton />)
    expect(container.firstChild).toHaveClass('w-80', 'bg-base-200', 'h-9', 'rounded-btn')
  })
})
