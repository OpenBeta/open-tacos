import { english } from '@/tests/translator'
import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import Grade, { GradeContexts } from '../../../js/grades/Grade'
import {
  AreaDesignationRadioGroup,
  ExplainAreaTypeLockTooltip,
  areaDesignationToDb,
  areaDesignationToForm
} from '../form/AreaDesignationRadioGroup'
import { BoulderingGradeInput, TradSportGradeInput } from '../form/GradeTextInput'
import { LegacyFAInput, legacyFaRules } from '../form/LegacyFAInput'
import { TotalLengthInput, climbLengthRules } from '../form/TotalLengthInput'

import type { JSX } from 'react'

jest.mock('../../../app/[locale]/(default)/editArea/[slug]/general/components/AreaItem', () => ({
  EntityIcon: () => null
}))

jest.mock('../../ui/Tooltip', () => ({
  __esModule: true,
  default: ({ children }: any) => <span>{children}</span>
}))

describe('area designation helpers', () => {
  it('converts area metadata to form values', () => {
    expect(areaDesignationToForm({ isBoulder: true, leaf: false })).toBe('boulder')
    expect(areaDesignationToForm({ isBoulder: false, leaf: true })).toBe('crag')
    expect(areaDesignationToForm({ isBoulder: false, leaf: false })).toBe('area')
  })

  it('converts form area types back to DB flags', () => {
    expect(areaDesignationToDb('boulder')).toEqual({ isLeaf: true, isBoulder: true })
    expect(areaDesignationToDb('crag')).toEqual({ isLeaf: true, isBoulder: false })
    expect(areaDesignationToDb('area')).toEqual({ isLeaf: false, isBoulder: false })
  })

  it('renders the area type radio group and lock tooltip', () => {
    function Wrapper (): JSX.Element {
      const form = useForm({ defaultValues: { areaType: 'crag' } })
      return (
        <FormProvider {...form}>
          <AreaDesignationRadioGroup disabled={false} />
        </FormProvider>
      )
    }

    render(<Wrapper />)
    expect(screen.getByText('Area type helps us organize subareas and climbs.')).toBeInTheDocument()
    expect(screen.getByText('Group other smaller areas.')).toBeInTheDocument()
    expect(screen.getByText('List rope climbing routes.')).toBeInTheDocument()
    expect(screen.getByText('List boulder problems.')).toBeInTheDocument()

    const { container } = render(<ExplainAreaTypeLockTooltip canEdit={false} />)
    expect(container.querySelector('svg')).toBeInTheDocument()
    const { container: empty } = render(<ExplainAreaTypeLockTooltip canEdit />)
    expect(empty).toBeEmptyDOMElement()
  })
})

describe('edit form input components', () => {
  function FormWrapper ({ children, defaultValues = {} }: { children: React.ReactNode, defaultValues?: any }): JSX.Element {
    const form = useForm({ defaultValues })
    return <FormProvider {...form}>{children}</FormProvider>
  }

  it('renders total length and legacy FA inputs with their validation rules', () => {
    expect(climbLengthRules(english)).toEqual({
      min: { value: 1, message: 'Enter a value between 1 and 9999.  Leave blank if unknown.' },
      max: { value: 9999, message: 'Enter a value between 1 and 9999.  Leave blank if unknown.' },
      valueAsNumber: true
    })
    expect(legacyFaRules(english).maxLength).toEqual({
      value: 100,
      message: '100 characters max'
    })

    render(
      <FormWrapper>
        <TotalLengthInput />
        <LegacyFAInput />
      </FormWrapper>
    )

    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveAttribute('placeholder', 'Example: 42')
    expect(screen.getByText('METERS')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'First Ascent' }))
      .toHaveAttribute('placeholder', 'Yamada Hanako, Jean Dupont, 02/2023')
  })

  it('renders trad/sport grade input and validates discipline selection', async () => {
    const user = userEvent.setup()
    const gradeObj = new Grade(GradeContexts.US, {}, {}, false)

    function Wrapper (): JSX.Element {
      const form = useForm({
        defaultValues: {
          gradeStr: '',
          disciplines: { sport: false, trad: false, aid: false, tr: false }
        }
      })
      return (
        <FormProvider {...form}>
          <TradSportGradeInput gradeObj={gradeObj} />
        </FormProvider>
      )
    }

    render(<Wrapper />)

    expect(screen.getByRole('textbox', { name: `${gradeObj.routeScaleName} Grade` })).toBeInTheDocument()
    expect(await screen.findByText('Please set at least 1 discipline')).toBeInTheDocument()

    const sport = screen.getByRole('checkbox', { name: 'Sport' })
    await user.click(sport)
    await waitFor(() => {
      expect(screen.queryByText('Please set at least 1 discipline')).not.toBeInTheDocument()
    })
    expect(sport).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Trad' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Aid' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'TR' })).not.toBeChecked()
  })

  it('renders the bouldering grade input with a locked bouldering checkbox', () => {
    const gradeObj = new Grade(GradeContexts.US, {}, { bouldering: true }, true)

    render(
      <FormWrapper>
        <BoulderingGradeInput gradeObj={gradeObj} />
      </FormWrapper>
    )

    expect(screen.getByRole('textbox', { name: 'Bouldering Grade' }))
      .toHaveAttribute('placeholder', gradeObj.boulderingScaleName)
    const checkbox = screen.getByRole('checkbox', { name: 'Bouldering' })
    expect(checkbox).toBeChecked()
    expect(checkbox).toBeDisabled()
  })
})
