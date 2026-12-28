import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import EditAreaError from '../error'
import Loading from '../loading'

describe('editArea route boundaries', () => {
  it('shows a retryable error state for transient load failures', () => {
    const reset = jest.fn()
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

    render(<EditAreaError error={new Error('API timeout')} reset={reset} />)

    expect(screen.getByRole('heading', { name: 'Unable to load the editor' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reset).toHaveBeenCalledTimes(1)
    expect(errorSpy).toHaveBeenCalled()

    errorSpy.mockRestore()
  })

  it('renders the loading skeleton above the edit layout', () => {
    const { container } = render(<Loading />)

    expect(container.querySelector('#loading')).toBeInTheDocument()
    expect(container.querySelectorAll('.card')).toHaveLength(3)
  })
})
