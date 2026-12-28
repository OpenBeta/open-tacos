import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import useResponsive from '../../../js/hooks/useResponsive'
import { AreaType } from '../../../js/types'
import AreaList from '../areaList'
import SubAreaItem from '../subAreaItem'
import ListItem from '../panel/listItem'
import { PanelHeader } from '../panel/panelHeader'

jest.mock('../../../js/hooks/useResponsive', () => ({
  __esModule: true,
  default: jest.fn()
}))

jest.mock('../../crag/tinyHistogram', () => ({
  __esModule: true,
  default: ({ data }: { data: number[] }) => <div data-testid='tiny-histogram'>{data.join(',')}</div>
}))

jest.mock('../../crag/mediumHistogram', () => ({
  __esModule: true,
  default: ({ data, columnLabels }: { data: number[], columnLabels: string[] }) =>
    <div data-testid='medium-histogram'>{`${data.join(',')}|${columnLabels.join(',')}`}</div>
}))

jest.mock('../../crag/disciplineDist', () => ({
  __esModule: true,
  default: ({ data }: { data: unknown }) => <div data-testid='discipline-dist'>{JSON.stringify(data)}</div>
}))

const mockedUseResponsive = useResponsive as jest.Mock

function makeArea (id: string, name: string, totalClimbs: number, leaf = true): AreaType {
  return {
    id,
    areaName: name,
    totalClimbs,
    metadata: { areaId: id, leaf },
    content: { description: `Description for ${name}` }
  } as unknown as AreaType
}

const listItemProps = {
  href: '/area/area-1/area-one',
  id: 'area-1',
  description: 'Area description',
  name: 'Area One',
  totalClimbs: 10,
  aggregate: {
    byGradeBand: { beginner: 1, intermediate: 2, advanced: 3, expert: 4 },
    byDiscipline: { sport: { total: 5, bands: { beginner: 1, intermediate: 2, advanced: 1, expert: 1 } } }
  } as any,
  content: { description: 'Area description' },
  onFocus: jest.fn(),
  onClick: jest.fn(),
  selected: false,
  isFav: false
}

describe('area components', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseResponsive.mockReturnValue({ isMobile: false })
  })

  describe('AreaList and SubAreaItem', () => {
    it('renders desktop subarea links and focuses/unfocuses through selection callbacks', () => {
      const onFocus = jest.fn()
      const areas = [
        makeArea('area-1', 'Area One', 10, true),
        makeArea('area-2', 'Area Two', 0, false)
      ]

      const { container } = render(
        <AreaList subAreas={areas} onFocus={onFocus} selected='area-1' />
      )

      expect(screen.getByText('Area One')).toBeInTheDocument()
      expect(screen.getByText('Area Two')).toBeInTheDocument()
      expect(container.textContent).toContain('10 Climbs in Area')
      expect(container.textContent).toContain('No Climbs in Area')

      fireEvent.click(screen.getByText('Area Two'))
      expect(onFocus).toHaveBeenCalledWith('area-2')

      onFocus.mockClear()
      fireEvent.click(screen.getByText('Area One'))
      expect(onFocus).toHaveBeenCalledWith(null)

      onFocus.mockClear()
      fireEvent.mouseLeave(container.firstChild as Element)
      expect(onFocus).toHaveBeenCalledWith(null)
    })

    it('renders mobile subarea items and only focuses when parent row is clicked', () => {
      mockedUseResponsive.mockReturnValue({ isMobile: true })
      const onFocus = jest.fn()
      const area = makeArea('area-1', 'Area One', 10, true)

      const { container } = render(
        <SubAreaItem subArea={area} onFocus={onFocus} selected />
      )

      expect(screen.getByRole('button', { name: 'Visit Area' })).toBeInTheDocument()
      expect(screen.getByText('Area One')).toBeInTheDocument()

      fireEvent.click(screen.getByText('Area One'))
      expect(onFocus).toHaveBeenCalledWith('area-1')

      onFocus.mockClear()
      fireEvent.click(screen.getByRole('button', { name: 'Visit Area' }))
      expect(onFocus).not.toHaveBeenCalled()
      expect(container.firstChild).toHaveClass('bg-gray-200')
    })
  })

  describe('ListItem', () => {
    it('renders summary, histograms, favorite heart and view link', () => {
      const onFocus = jest.fn()
      const onClick = jest.fn()
      const { container } = render(
        <ListItem {...listItemProps} onFocus={onFocus} onClick={onClick} selected isFav />
      )

      expect(screen.getByText(/Area One/)).toBeInTheDocument()
      expect(screen.getByText('❤️')).toBeInTheDocument()
      expect(screen.getByTestId('tiny-histogram')).toHaveTextContent('1,2,3,4')
      expect(screen.getByTestId('medium-histogram')).toHaveTextContent('1,2,3,4|Beginner,Intermediate,Advanced,Expert')
      expect(screen.getByTestId('discipline-dist')).toBeInTheDocument()
      expect(screen.getByText('View')).toBeInTheDocument()
      expect(container.textContent).toContain('10 Climbs')

      const item = container.querySelector('#area-1') as Element
      expect(item).toHaveAttribute('title', '')
      fireEvent.click(item)
      fireEvent.mouseEnter(item)
      expect(onClick).toHaveBeenCalledWith('area-1')
      expect(onFocus).toHaveBeenCalledWith('area-1')
    })

    it('handles zero climbs and unselected/favorite states', () => {
      const { container } = render(
        <ListItem {...listItemProps} totalClimbs={0} selected={false} isFav={false} />
      )

      expect(screen.queryByText('❤️')).not.toBeInTheDocument()
      expect(container.textContent).toContain('No Climbs')
      const item = container.querySelector('#area-1') as Element
      expect(item).toHaveAttribute('title', 'Click to Expand')
    })
  })

  describe('PanelHeader', () => {
    it('renders title, google maps link, coordinates and description', () => {
      render(
        <PanelHeader
          title='Yosemite Valley'
          latitude={37.865101}
          longitude={-119.538329}
          description='A beautiful valley'
        />
      )

      expect(screen.getByRole('heading', { level: 1, name: 'Yosemite Valley' })).toBeInTheDocument()
      const mapLink = screen.getByRole('link')
      expect(mapLink).toHaveAttribute(
        'href',
        'https://www.google.com/maps/place/37.865101,-119.538329'
      )
      expect(screen.getByText('37.86510, -119.53833')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 3, name: 'Description' })).toBeInTheDocument()
      expect(screen.getByText('A beautiful valley')).toBeInTheDocument()
    })

    it('omits the description section when description is empty', () => {
      render(
        <PanelHeader
          title='Empty Area'
          latitude={0}
          longitude={0}
          description=''
        />
      )

      expect(screen.getByRole('heading', { level: 1, name: 'Empty Area' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { level: 3, name: 'Description' })).not.toBeInTheDocument()
    })
  })
})
