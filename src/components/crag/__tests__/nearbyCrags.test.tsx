import { render } from '@testing-library/react'
import NearbyCrags from '../nearbyCrags'

describe('NearbyCrags', () => {
  it('renders an empty container', () => {
    const { container } = render(<NearbyCrags nearTo='area-1' />)

    expect(container.firstChild).toBeEmptyDOMElement()
  })
})
