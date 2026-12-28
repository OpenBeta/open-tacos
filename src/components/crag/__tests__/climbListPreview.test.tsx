import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { FormProvider, useForm } from 'react-hook-form'
import { ClimbListPreview, findDeletedCandidates } from '../ClimbListPreview'
import type { SummaryHTMLFormProps } from '../cragSummary'

import type { JSX } from 'react'

const initialClimbs: any[] = [
  {
    id: 'c1',
    climbId: 'c1',
    name: 'Alpha',
    gradeStr: '5.10',
    leftRightIndex: 0,
    disciplines: { sport: true }
  },
  {
    id: 'c2',
    climbId: 'c2',
    name: 'New Project',
    gradeStr: '',
    leftRightIndex: 1,
    isNew: true,
    disciplines: {}
  },
  {
    id: 'c3',
    climbId: 'c3',
    name: 'Trad Line',
    gradeStr: '5.8',
    leftRightIndex: 2,
    disciplines: { trad: true }
  }
]

function Harness ({
  editable,
  initial = initialClimbs,
  allowDelete = false
}: {
  editable: boolean
  initial?: any[]
  allowDelete?: boolean
}): JSX.Element {
  const form = useForm<SummaryHTMLFormProps>({
    defaultValues: { climbList: initial }
  })
  return (
    <FormProvider {...form}>
      <ClimbListPreview editable={editable} />
      {allowDelete && (
        <button
          type='button'
          onClick={() => {
            form.setValue('climbList', [initial[1], initial[2]], { shouldDirty: true })
          }}
        >
          Delete First
        </button>
      )}
      <button
        type='button'
        onClick={() => {
          form.setValue('climbList.2.name', 'Renamed', { shouldDirty: true })
          form.setValue('climbList.2.gradeStr', '5.9', { shouldDirty: true })
          form.setError('climbList.2.gradeStr', { type: 'custom', message: 'Invalid grade' })
        }}
      >
        Dirty Third
      </button>
    </FormProvider>
  )
}

describe('ClimbListPreview', () => {
  it('renders climb rows, links, grades and disciplines', () => {
    render(<Harness editable={false} />)

    expect(screen.getByText(/Climbs/)).toHaveTextContent('Climbs (3)')
    expect(screen.getByRole('link', { name: /Alpha/ })).toHaveAttribute('href', '/climb/c1')
    expect(screen.getByText('5.10')).toBeInTheDocument()
    expect(screen.getByText(/^sport$/i)).toBeInTheDocument()
    expect(screen.getByText('New Project')).toBeInTheDocument()
    expect(screen.getByText('Grade not set')).toBeInTheDocument()
    expect(screen.getByText('Disciplines not set')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /New Project/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Trad Line/ })).toHaveAttribute('href', '/climb/c3')
    expect(screen.getByText(/^trad$/i)).toBeInTheDocument()
  })

  it('renders None when there are no climbs', () => {
    render(<Harness editable={false} initial={[]} />)
    expect(screen.getByText('(0)')).toBeInTheDocument()
    expect(screen.getByText('None')).toBeInTheDocument()
  })

  it('shows deleted candidates and hides them when not editable', () => {
    const { rerender } = render(<Harness editable allowDelete />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete First' }))

    expect(screen.getByText(/To Be Deleted/)).toHaveTextContent('To Be Deleted (1)')
    expect(screen.getAllByText('Alpha').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('(2)')).toBeInTheDocument()

    rerender(<Harness editable={false} />)
    expect(screen.queryByText(/To Be Deleted/)).not.toBeInTheDocument()
  })

  it('applies dirty and error styling when edits exist', () => {
    const withErrors = initialClimbs.map((item, index) =>
      index === 2 ? { ...item, errors: { gradeStr: 'Invalid grade' } } : { ...item }
    )
    render(<Harness editable initial={withErrors} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dirty Third' }))

    const renamed = screen.getByText('Renamed')
    expect(renamed).toHaveClass('italic', 'text-accent')
    const grade = screen.getByText('5.9')
    expect(grade).toHaveClass('italic', 'text-accent', 'underline', 'decoration-wavy')
  })

  it('finds deleted climbs by climbId', () => {
    const deleted = findDeletedCandidates(initialClimbs as any, [initialClimbs[1], initialClimbs[2]] as any)
    expect(deleted).toHaveLength(1)
    expect(deleted[0].climbId).toBe('c1')
    expect(deleted[0].id).toBe('c1')
  })
})
