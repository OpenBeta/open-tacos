import { render, screen } from '@testing-library/react'
import { useIntersection } from 'react-use'
import { StickyHeader, Skeleton } from '../StickyHeader'

jest.mock('react-use', () => ({
  useIntersection: jest.fn()
}))

jest.mock('../../breadcrumbs/AreaCrumbs', () => ({
  AreaCrumbs: () => null
}))

const mockedUseIntersection = useIntersection as jest.Mock

describe('StickyHeader', () => {
  it('renders crumbs and the form action with top styling when intersecting', () => {
    mockedUseIntersection.mockReturnValue({ isIntersecting: true })

    const { container } = render(
      <StickyHeader
        ancestors={['ancestor']}
        pathTokens={['USA', 'California']}
        formAction={<button type='button'>Save</button>}
      />
    )

    expect(container.firstChild).toHaveClass('border-b', 'backdrop-blur-sm')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('omits top styling when not intersecting', () => {
    mockedUseIntersection.mockReturnValue({ isIntersecting: false })

    const { container } = render(
      <StickyHeader
        ancestors={[]}
        pathTokens={[]}
        formAction={<button type='button'>Save</button>}
      />
    )

    expect(container.firstChild).not.toHaveClass('border-b')
    expect(container.firstChild).not.toHaveClass('backdrop-blur-sm')
  })
})

describe('Skeleton', () => {
  it('renders the sticky header skeleton placeholder', () => {
    const { container } = render(<Skeleton />)

    expect(container.firstChild).toBeInTheDocument()
    expect(container.querySelector('.rounded-box')).toBeInTheDocument()
  })
})
