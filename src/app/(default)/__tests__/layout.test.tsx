import { render, screen } from '@testing-library/react'
import DefaultLayout, { metadata } from '../layout'

jest.mock('../header', () => ({
  __esModule: true,
  default: () => <header data-testid='header' />
}))
jest.mock('../components/PageFooter', () => ({
  PageFooter: () => <footer data-testid='footer' />
}))
jest.mock('../../../components/auth/NextAuthProvider', () => ({
  NextAuthProvider: ({ children }: any) => <div data-testid='auth-provider'>{children}</div>
}))
jest.mock('../../../components/toast/ReactToastifyProvider', () => ({
  ReactToastifyProvider: () => <div data-testid='toast-provider' />
}))
jest.mock('../components/ui/GlobalAlerts', () => ({
  BlockingAlertUploadingInProgress: () => <div data-testid='upload-alert' />
}))

describe('default app layout', () => {
  it('exports site metadata', () => {
    expect(metadata.title).toBe('OpenBeta')
    expect(metadata.description).toBe('Free rock climbing platform')
    expect(metadata.openGraph?.images).toBe('/south-africa-og.jpeg')
    expect(metadata.metadataBase?.toString()).toMatch(/^https?:\/\//)
  })

  it('renders providers, header, footer, alerts and page children', () => {
    render(
      <DefaultLayout>
        <main data-testid='page-content'>Content</main>
      </DefaultLayout>
    )
    const provider = screen.getByTestId('auth-provider')
    expect(provider).toContainElement(screen.getByTestId('header'))
    expect(provider).toContainElement(screen.getByTestId('page-content'))
    expect(provider).toContainElement(screen.getByTestId('footer'))
    expect(screen.getByTestId('toast-provider')).toBeInTheDocument()
    expect(screen.getByTestId('upload-alert')).toBeInTheDocument()
  })
})
