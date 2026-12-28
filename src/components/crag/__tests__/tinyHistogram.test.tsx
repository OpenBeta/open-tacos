import { render } from '@testing-library/react'
import TinyHistogram from '../tinyHistogram'

describe('TinyHistogram', () => {
  it('normalizes values to the default vertical resolution and shows the title', () => {
    const { container } = render(<TinyHistogram data={[1, 2]} title='Tiny distribution' />)

    expect(container.firstChild).toHaveAttribute('title', 'Tiny distribution')
    expect(container.querySelectorAll('.pr-1')).toHaveLength(2)
    expect(container.querySelectorAll('.bg-gray-600')).toHaveLength(6)
    expect(container.querySelectorAll('.bg-gray-200')).toHaveLength(2)
  })

  it('respects a custom vertical resolution and handles zero values', () => {
    const { container } = render(
      <TinyHistogram data={[0, 2]} verticalResolution={2} />
    )

    expect(container.querySelectorAll('.pr-1')).toHaveLength(2)
    expect(container.querySelectorAll('.bg-gray-600')).toHaveLength(2)
    expect(container.querySelectorAll('.bg-gray-200')).toHaveLength(2)
  })
})
