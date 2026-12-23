import { render, screen } from '@testing-library/react'
import MediumHistogram from '../mediumHistogram'

describe('MediumHistogram', () => {
  it('renders normalized columns with labels and title', () => {
    const { container } = render(
      <MediumHistogram
        data={[1, 2]}
        title='Medium distribution'
        columnLabels={['Low', 'High']}
        verticalResolution={2}
      />
    )

    expect(container.firstChild).toHaveAttribute('title', 'Medium distribution')
    expect(screen.getByText('Low')).toBeInTheDocument()
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(container.querySelectorAll('.bg-slate-700')).toHaveLength(3)
    expect(container.querySelectorAll('.bg-slate-200')).toHaveLength(1)
  })

  it('uses the default resolution and empty labels when not provided', () => {
    const { container } = render(<MediumHistogram data={[4]} />)

    expect(container.querySelectorAll('.bg-slate-700')).toHaveLength(4)
    expect(container.querySelectorAll('.bg-slate-200')).toHaveLength(0)
  })
})
