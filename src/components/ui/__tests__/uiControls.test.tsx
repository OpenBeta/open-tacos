import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { GradeScales } from '@openbeta/sandbag'
import GradeGraph from '../Graphs/GradeGraphs'
import StatsPanel from '../StatsPanel'
import ComboBox from '../ComboBox'
import MultiSelect, { BaseMultiSelect } from '../form/MultiSelect'
import Description, { summarize } from '../Description'
import { BaseButton, Button, ButtonVariant } from '../BaseButton'
import Drawer from '../Drawer'
import RouteGradeChip from '../RouteGradeChip'
import RouteCard from '../RouteCard'
import AreaCard from '../AreaCard'
import RouteTypeChips from '../RouteTypeChips'
import Counter from '../Counter'
import Sheet from '../Sheet'
import DensityBar from '../Statistics/DensityBar'
import Checkbox from '../form/Checkbox'
import Select from '../form/Select'
import Card from '../Card'
import BackerCard from '../BackerCard'
import MCard from '../MCard'
import TacoIcon from '../TacoIcon'
import AlertDialog, { LeanAlert, BlockingAlert, AlertAction } from '../micro/AlertDialogue'
import Tooltip, { ControlledTooltip } from '../Tooltip'
import { SectionContainer, Padding } from '../../../app/(default)/components/ui/SectionContainer'
import { BlockingAlertUploadingInProgress } from '../../../app/(default)/components/ui/GlobalAlerts'

import type { JSX } from 'react'

const mockUploadingState = { uploading: false }

jest.mock('../../../assets/icons/brain.svg', () => ({
  __esModule: true,
  default: ({ className }: any) => <svg data-testid='brain-icon' className={className} />
}))
jest.mock('../../../assets/icons/droppin.svg', () => ({
  __esModule: true,
  default: ({ className }: any) => <svg data-testid='pin-icon' className={className} />
}))
jest.mock('../../../js/stores/useUserGalleryStore', () => ({
  useUserGalleryStore: (selector: any) => selector(mockUploadingState)
}))
jest.mock('../DropdownMenu', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    DropdownMenu: ({ children }: any) => React.createElement('div', { 'data-testid': 'dropdown-menu' }, children),
    DropdownTrigger: ({ children, className }: any) =>
      React.createElement('button', { type: 'button', className, 'data-testid': 'dropdown-trigger' }, children),
    DropdownContent: ({ children }: any) =>
      React.createElement('div', { 'data-testid': 'dropdown-content' }, children),
    DropdownItem: ({ text, onSelect }: any) =>
      React.createElement('button', { type: 'button', 'data-testid': 'dropdown-item', onClick: onSelect }, text),
    DropdownSeparator: () => React.createElement('hr')
  }
})

function FormWrapper ({
  defaultValues,
  errors,
  children
}: {
  defaultValues: any
  errors?: any
  children: React.ReactNode
}): JSX.Element {
  const form = useForm({ defaultValues, errors })
  return <FormProvider {...form}>{children}</FormProvider>
}

function WatchedValue ({ name }: { name: string }): JSX.Element {
  const value = useWatch({ name })
  return <span data-testid='watched-value'>{JSON.stringify(value)}</span>
}

describe('UI controls and cards', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUploadingState.uploading = false
  })

  it('renders GradeGraph buckets for YDS and V-scale grades', () => {
    const { rerender, container } = render(
      <GradeGraph
        grades={[
          { label: '5.10a', count: 4 },
          { label: '5.15a', count: 1 },
          { label: '5.9', count: 2 }
        ] as any}
        total={7}
        bucketType={GradeScales.YDS}
      />
    )
    expect(screen.getByText('<5.10')).toBeInTheDocument()
    expect(screen.getByText('>5.14')).toBeInTheDocument()
    expect(container.querySelectorAll('div[style*="margin-bottom"]').length).toBeGreaterThan(0)

    rerender(
      <GradeGraph
        grades={[
          { label: 'V1', count: 3 },
          { label: 'V20', count: 1 }
        ] as any}
        total={4}
        bucketType={GradeScales.VSCALE}
        maxHeight={40}
        width={20}
      />
    )
    expect(container.querySelector('.flex.items-baseline')).toBeInTheDocument()
    expect(container.querySelector('div[style*="width: 20px"]')).toBeInTheDocument()
    expect(container.textContent).toContain('V')
  })

  it('renders StatsPanel mobile and increments desktop counters over time', () => {
    jest.useFakeTimers()
    const { container } = render(
      <StatsPanel totalClimbs={100} totalCrags={80} isMobile={false} className='custom-panel' />
    )
    expect(container.firstChild).toHaveClass('custom-panel')
    expect(container.querySelectorAll('svg')).toHaveLength(2)
    expect(screen.getByText('50')).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(50)
    })
    expect(screen.getByText('51')).toBeInTheDocument()
    expect(screen.getByText('31')).toBeInTheDocument()
    jest.useRealTimers()

    const mobile = render(<StatsPanel totalClimbs={10} totalCrags={5} isMobile />)
    expect(mobile.container.querySelectorAll('svg')).toHaveLength(0)
    expect(mobile.getAllByText('Climbs').length).toBeGreaterThanOrEqual(1)
    expect(mobile.getAllByText('Crags').length).toBeGreaterThanOrEqual(1)
  })

  it('renders ComboBox single, multiple and disabled options', async () => {
    const singleChange = jest.fn()
    const options = [
      { id: 1, name: 'Trad' },
      { id: 2, name: 'Sport' },
      { id: 3, name: 'Disabled', disabled: true }
    ]
    const { rerender } = render(
      <ComboBox options={options} value={options[0]} onChange={singleChange} label='Style' selectClassName='custom-select' />
    )
    expect(screen.getByText('Style')).toBeInTheDocument()
    expect(screen.getByText('Trad')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByText('Sport')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Sport'))
    expect(singleChange).toHaveBeenCalledWith(options[1])

    const multiChange = jest.fn()
    rerender(
      <ComboBox
        options={options}
        value={[options[0], options[1]]}
        onChange={multiChange}
        label=''
        multiple
      />
    )
    expect(screen.getByText('Trad, Sport')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button'))
    const optionNodes = screen.getAllByRole('option')
    fireEvent.click(optionNodes[0])
    expect(multiChange).toHaveBeenCalled()
  })

  it('renders MultiSelect and updates form values through ComboBox', async () => {
    const { container } = render(
      <FormWrapper defaultValues={{ colors: ['red'] }}>
        <MultiSelect
          label='Colors'
          name='colors'
          options={['red', 'blue', 'green']}
          disabledOptions={['green']}
          helper='Choose colors'
        />
        <WatchedValue name='colors' />
      </FormWrapper>
    )
    expect(screen.getByText('Colors')).toBeInTheDocument()
    expect(screen.getByText('Choose colors')).toBeInTheDocument()
    expect(screen.getByText('red')).toBeInTheDocument()
    expect(screen.getByTestId('watched-value')).toHaveTextContent('["red"]')
    expect(container.querySelector('.form-control')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button'))
    const blueOption = screen.getByText('blue')
    fireEvent.click(blueOption)
    await waitFor(() => {
      expect(screen.getByTestId('watched-value').textContent).toContain('blue')
    })
  })

  it('renders MultiSelect loading and error states and BaseMultiSelect', () => {
    const { container } = render(
      <FormWrapper defaultValues={{ colors: ['red'] }} errors={{ colors: { message: 'Pick at least one' } }}>
        <MultiSelect
          label='Colors'
          name='colors'
          options={['red', 'blue']}
          helper='Helper hidden on error'
        />
      </FormWrapper>
    )
    expect(screen.getByText('Pick at least one')).toBeInTheDocument()
    expect(screen.queryByText('Helper hidden on error')).not.toBeInTheDocument()
    expect(container.querySelector('.text-error')).toBeInTheDocument()

    function BaseHarness (): JSX.Element {
      const form = useForm()
      return <BaseMultiSelect name='empty' formContext={form as any} options={['a']} />
    }
    render(<BaseHarness />)
    expect(screen.getByText('Loading ...')).toBeInTheDocument()
  })

  it('summarizes descriptions and toggles full description', () => {
    expect(summarize('short text', 5)).toEqual(['short text', ''])
    expect(summarize('', 5)).toEqual(['', ''])
    expect(summarize('one two three four five six', 3)).toEqual(['one two three', ''])
    const sentenceText = 'First sentence ends here. Second sentence continues with more words and ends. Third.'
    const [content, overflow] = summarize(sentenceText, 4)
    expect(content.length).toBeGreaterThan(0)
    expect(overflow.length).toBeGreaterThan(0)

    const { rerender } = render(<Description cont='' maxLength={10} />)
    expect(screen.getByText('No description found')).toBeInTheDocument()

    rerender(<Description cont='short description' maxLength={10} />)
    expect(screen.getByText('short description')).toBeInTheDocument()
    expect(screen.queryByTestId('show-button')).not.toBeInTheDocument()

    rerender(<Description cont={sentenceText} maxLength={4} />)
    const showButton = screen.getByTestId('show-button')
    fireEvent.click(showButton)
    expect(screen.getByTestId('hide-button')).toBeInTheDocument()
    expect(screen.getByTestId('description-hidden-section').querySelector('p')).toHaveAttribute('aria-hidden', 'false')
    fireEvent.click(screen.getByTestId('hide-button'))
    expect(screen.getByTestId('description-hidden-section').querySelector('p')).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders BaseButton and Button variants, links and click handlers', () => {
    const onClick = jest.fn()
    const { rerender, container } = render(
      <BaseButton
        label='Click me'
        onClick={onClick}
        variant={ButtonVariant.ROUNDED_ICON_CONTRAST}
        size='sm'
        ariaLabel='icon button'
        disabled
      />
    )
    expect(screen.getByRole('button', { name: 'icon button' })).toBeDisabled()
    expect(container.querySelector('button')).toHaveClass('p-0.5')

    rerender(<BaseButton label='Click me' onClick={onClick} variant={ButtonVariant.ROUNDED_ICON_CONTRAST} size='lg' />)
    fireEvent.click(screen.getByText('Click me'))
    expect(onClick).toHaveBeenCalled()

    rerender(<Button label='External' href='https://example.com' target='_blank' rel='noreferrer' />)
    const link = screen.getByRole('link', { name: 'External' })
    expect(link).toHaveAttribute('href', 'https://example.com')
    expect(link).toHaveAttribute('target', '_blank')

    rerender(<Button label='Action' onClick={onClick} variant={ButtonVariant.SOLID_PRIMARY} />)
    fireEvent.click(screen.getByText('Action'))
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('renders Drawer with area grade graphs and empty state', () => {
    const area: any = {
      areaName: 'Yosemite',
      totalClimbs: 12,
      metadata: { areaId: 'area-1' },
      aggregate: {
        byGrade: [
          { label: '5.10a', count: 4 },
          { label: 'V3', count: 2 }
        ]
      }
    }
    const { rerender } = render(<Drawer areas={[area]} className='extra-drawer' />)
    expect(screen.getByText('Yosemite')).toBeInTheDocument()
    expect(screen.getByText('12 climbs')).toBeInTheDocument()
    expect(document.querySelector('.extra-drawer')).toBeInTheDocument()
    expect(document.querySelectorAll('.flex.items-baseline').length).toBeGreaterThanOrEqual(1)

    rerender(<Drawer areas={[]} />)
    expect(screen.getByText('Select an area on the map to see more info')).toBeInTheDocument()
  })

  it('renders RouteGradeChip, RouteCard, AreaCard and RouteTypeChips', () => {
    const { rerender } = render(<RouteGradeChip gradeStr='5.10a' safety={'X' as any} size='text-lg' />)
    expect(screen.getByRole('link', { name: '5.10a X' })).toHaveAttribute(
      'href',
      'https://www.sportrock.com/post/understanding-climbing-grades'
    )
    expect(screen.getByText('5.10a X').parentElement).toHaveClass('text-lg')

    rerender(<RouteGradeChip gradeStr='' safety={'UNSPECIFIED' as any} />)
    expect(screen.getByRole('link', { name: 'UNKNOWN' })).toBeInTheDocument()

    const types = ['trad', 'sport'] as any
    rerender(
      <RouteCard
        routeName='Regular Northwest Face'
        type={types}
        safety={'X' as any}
        yds='5.12a'
        fa='FA Alice'
        pathTokens={['USA', 'Yosemite']}
      />
    )
    expect(screen.getByText('Regular Northwest Face')).toBeInTheDocument()
    expect(screen.getByText('FA Alice')).toBeInTheDocument()
    expect(screen.getByLabelText('area-minicrumbs')).toHaveTextContent('USA')
    expect(screen.getByText('5.12a X')).toBeInTheDocument()
    expect(screen.getByText('trad')).toBeInTheDocument()

    rerender(
      <RouteCard routeName='No FA Route' type={types} yds='5.9' fa={null as any} />
    )
    expect(screen.getByText('No FA Route')).toBeInTheDocument()
    expect(screen.queryByLabelText('area-minicrumbs')).not.toBeInTheDocument()
    expect(screen.queryByText('5.9')).not.toBeInTheDocument()

    rerender(
      <AreaCard
        areaName='Yosemite Valley'
        stats={{ percents: [50, 50], colors: ['#111', '#222'] }}
      />
    )
    expect(screen.getByText('Yosemite Valley')).toBeInTheDocument()
    rerender(<AreaCard areaName='No Stats' />)
    expect(screen.getByText('No Stats')).toBeInTheDocument()

    rerender(<RouteTypeChips types={types} size='sm' />)
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('renders Counter, Sheet, DensityBar, Card, BackerCard, MCard and TacoIcon', () => {
    const { rerender } = render(<Counter icon={null} counter={42} label='Climbs' />)
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('Climbs')).toBeInTheDocument()
    rerender(<Counter icon={<span data-testid='counter-icon'>icon</span>} counter={0} label='Crags' />)
    expect(screen.getByTestId('counter-icon')).toBeInTheDocument()

    rerender(<Sheet>Sheet child</Sheet>)
    expect(screen.getByText('Sheet child')).toHaveClass('border-0', 'm-4', 'lg:m-6')
    rerender(<Sheet borderClass='border-2' paddingClass='p-2'>Custom Sheet</Sheet>)
    expect(screen.getByText('Custom Sheet')).toHaveClass('border-2', 'p-2')

    rerender(<DensityBar level={1} max={3} />)
    expect(document.querySelectorAll('.bg-slate-500')).toHaveLength(2)
    expect(document.querySelectorAll('.bg-slate-200')).toHaveLength(1)

    rerender(
      <Card footer={<div data-testid='card-footer'>Footer</div>}>
        <span>Card body</span>
      </Card>
    )
    expect(screen.getByText('Card body')).toBeInTheDocument()
    expect(screen.getByTestId('card-footer')).toBeInTheDocument()

    rerender(<BackerCard name='Backer Name' imageUrl='/backer.png' />)
    expect(screen.getByText('Backer Name')).toBeInTheDocument()
    expect(document.querySelector('img[src="/backer.png"]')).toBeInTheDocument()

    rerender(<MCard />)
    expect(screen.getByText('foo')).toBeInTheDocument()

    rerender(<TacoIcon className='taco-class' height={48} width={48} />)
    expect(document.getElementById('tacoicon')).toHaveClass('taco-class')
  })

  it('toggles Checkbox through react-hook-form', async () => {
    render(
      <FormWrapper defaultValues={{ agree: false }}>
        <Checkbox label='Agree to terms' name='agree' />
        <WatchedValue name='agree' />
      </FormWrapper>
    )
    const checkbox = screen.getByRole('checkbox', { name: 'Agree to terms' })
    expect(checkbox).not.toBeChecked()
    fireEvent.click(checkbox)
    await waitFor(() => {
      expect(checkbox).toBeChecked()
    })
    expect(screen.getByTestId('watched-value')).toHaveTextContent('true')
  })

  it('renders Select options, updates form, helper and error states', async () => {
    const { rerender } = render(
      <FormWrapper defaultValues={{ choice: 'first' }}>
        <Select
          label='Choice'
          name='choice'
          options={['first', 'second', 'third']}
          defaultOption='first'
          helper='Pick one option'
        />
        <WatchedValue name='choice' />
      </FormWrapper>
    )
    expect(screen.getByText('Choice')).toBeInTheDocument()
    expect(screen.getByText('Pick one option')).toBeInTheDocument()
    expect(screen.getByTestId('dropdown-trigger')).toHaveTextContent('first')
    const items = screen.getAllByTestId('dropdown-item')
    expect(items.map(item => item.textContent)).toEqual(['first', 'second', 'third'])
    fireEvent.click(items[1])
    await waitFor(() => {
      expect(screen.getByTestId('watched-value')).toHaveTextContent('"second"')
    })

    rerender(
      <FormWrapper
        defaultValues={{ choice: 'first' }}
        errors={{ choice: { message: 'Invalid choice' } }}
      >
        <Select
          label='Choice'
          name='choice'
          options={['first']}
          defaultOption='first'
          helper='Hidden helper'
        />
      </FormWrapper>
    )
    expect(screen.getByText('Invalid choice')).toBeInTheDocument()
    expect(screen.queryByText('Hidden helper')).not.toBeInTheDocument()
  })

  it('opens AlertDialog, triggers confirm/cancel and hides optional parts', () => {
    const onConfirm = jest.fn()
    const onCancel = jest.fn()
    const { rerender } = render(
      <AlertDialog
        title='Custom dialog title'
        button={<button type='button'>Open Dialog</button>}
        confirmText='Yes'
        cancelText='No'
        onConfirm={onConfirm}
        onCancel={onCancel}
      >
        <span>Dialog body</span>
      </AlertDialog>
    )
    fireEvent.click(screen.getByText('Open Dialog'))
    expect(screen.getByText('Custom dialog title')).toBeInTheDocument()
    expect(screen.getByRole('alertdialog', { name: 'Custom dialog title' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('No'))
    expect(onCancel).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Open Dialog'))
    fireEvent.click(screen.getByText('Yes'))
    expect(onConfirm).toHaveBeenCalled()

    rerender(
      <AlertDialog button='Open' hideTitle hideCancel hideConfirm customPositionClasses='custom-position'>
        Body only
      </AlertDialog>
    )
    fireEvent.click(screen.getByText('Open'))
    expect(screen.getByText('Body only')).toBeInTheDocument()
    expect(screen.queryByText('Cancel')).not.toBeInTheDocument()
    expect(screen.queryByText('Okay')).not.toBeInTheDocument()

    // The title is visually hidden but still names the dialog for screen readers.
    const hiddenTitle = screen.getByText('Are you sure?')
    expect(hiddenTitle).toHaveClass('sr-only')
    expect(screen.getByRole('alertdialog', { name: 'Are you sure?' })).toBeInTheDocument()
  })

  it('renders LeanAlert, BlockingAlert and AlertAction wrappers', () => {
    render(
      <LeanAlert
        icon={<span data-testid='lean-icon' />}
        title='Lean title'
        description='Lean description'
        className='lean-class'
        stackChildren
        closeOnEsc={false}
      >
        <AlertAction className='action-btn'>Action OK</AlertAction>
      </LeanAlert>
    )
    expect(screen.getByText('Lean title')).toBeInTheDocument()
    expect(screen.getByText('Lean description')).toBeInTheDocument()
    expect(screen.getByTestId('lean-icon')).toBeInTheDocument()
    expect(document.querySelector('.lean-class')).toBeInTheDocument()
    expect(screen.getByText('Action OK')).toBeInTheDocument()

    render(<BlockingAlert title='Blocking title' description='Blocking description' />)
    expect(screen.getByText('Blocking title')).toBeInTheDocument()
    expect(screen.getByText('Blocking description')).toBeInTheDocument()
  })

  it('renders SectionContainer, GlobalAlerts and Tooltip wrappers', () => {
    const { rerender, container } = render(
      <SectionContainer header={<h2>Header</h2>} className='extra-section'>
        Section body
      </SectionContainer>
    )
    expect(screen.getByText('Header')).toBeInTheDocument()
    expect(screen.getByText('Section body')).toBeInTheDocument()
    expect(container.querySelector('section')).toHaveClass('extra-section')
    rerender(
      <SectionContainer header={<h2>Header</h2>} padding={Padding.default}>
        Body
      </SectionContainer>
    )
    expect(container.querySelector('section')).toHaveClass('p-4', 'lg:p-8')

    mockUploadingState.uploading = false
    const alertView = render(<BlockingAlertUploadingInProgress />)
    expect(alertView.container).toBeEmptyDOMElement()
    mockUploadingState.uploading = true
    alertView.rerender(<BlockingAlertUploadingInProgress />)
    expect(screen.getByText('Uploading')).toBeInTheDocument()
    expect(alertView.container.querySelector('progress')).toBeInTheDocument()

    rerender(
      <>
        <Tooltip content='Tooltip content' enabled={false}>
          <button type='button'>Disabled tooltip trigger</button>
        </Tooltip>
        <ControlledTooltip open={false} content='Controlled content'>
          <button type='button'>Controlled trigger</button>
        </ControlledTooltip>
      </>
    )
    expect(screen.getByText('Disabled tooltip trigger')).toBeInTheDocument()
    expect(screen.getByText('Controlled trigger')).toBeInTheDocument()
  })
})
