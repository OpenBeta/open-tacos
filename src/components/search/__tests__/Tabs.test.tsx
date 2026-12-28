import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Tabs from '../Tabs'

const panels = [
  <div key='one-panel'>Panel one</div>,
  <div key='two-panel'>Panel two</div>
]

describe('Tabs', () => {
  it('renders labels and switches the selected tab panel', async () => {
    const user = userEvent.setup()

    render(<Tabs labels={['One', 'Two']} panelCompList={panels} />)

    const one = screen.getByRole('tab', { name: 'One' })
    const two = screen.getByRole('tab', { name: 'Two' })
    expect(one).toHaveAttribute('aria-selected', 'true')
    expect(two).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByText('Panel one')).toBeInTheDocument()

    await user.click(two)

    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Panel two')).toBeInTheDocument()
  })
})
