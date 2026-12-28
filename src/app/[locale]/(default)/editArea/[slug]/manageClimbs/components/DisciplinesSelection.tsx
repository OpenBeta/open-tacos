'use client'
import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { useEffect } from 'react'
import { UseFormReturn, useWatch, FieldPath } from 'react-hook-form'
import clx from 'classnames'
import { getScale } from '@openbeta/sandbag'

import { BaseInput } from '@/components/ui/form/Input'
import { ClimbDisciplineRecord, RulesType } from '@/js/types'
import { CLIMB_ARRAY_FIELD_NAME } from './DynamicClimbInputList'
import { defaultDisciplines } from '@/js/grades/util'
import { GradeContexts, gradeContextToGradeScales } from '@/js/grades/Grade'
import { AddClimbsFormData } from './AddClimbsForm'

interface FieldArrayInputProps {
  index: number
  formContext: UseFormReturn<AddClimbsFormData>
  gradeContext: GradeContexts
}

/**
 * Disciplines selection and grade input.
 * When the climb name is not empty, at least one discipline must be selected.
 */
export const DisciplinesSelection: React.FC<FieldArrayInputProps> = ({ formContext, index, gradeContext }) => {
  const t = useTranslations()
  const { setValue, setError, clearErrors, formState: { errors }, control } = formContext

  const disciplines = useWatch({
    control,
    name: `${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines` as FieldPath<AddClimbsFormData>
  }) as Partial<ClimbDisciplineRecord>

  const climbName = useWatch({
    control,
    name: `${CLIMB_ARRAY_FIELD_NAME}.${index}.name` as FieldPath<AddClimbsFormData>
  }) as string

  const numberOfCheckedDisciplines = Object.values(disciplines ?? {}).filter(el => el).length

  useEffect(() => {
    if (disciplines != null) {
      const hasDiscipline = Object.values(disciplines).some(el => el)
      if (hasDiscipline) {
        clearErrors(`${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines` as FieldPath<AddClimbsFormData>)
      } else if (climbName != null && climbName.trim() !== '') {
        setError(`${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines` as FieldPath<AddClimbsFormData>, { type: 'custom', message: t('Edit.selectDiscipline') })
      }
    }
  }, [t, disciplines, climbName, index, setError, clearErrors])

  const clearAll = (): void => {
    setValue(`${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines` as FieldPath<AddClimbsFormData>, defaultDisciplines())
  }

  const hasError = (errors?.climbList?.[index]?.disciplines ?? null) != null && (climbName?.trim() ?? '') !== ''

  return (
    <>
      <fieldset className='border rounded-box p-4 '>
        <legend className='text-sm py-2 px-1'>{t('Edit.disciplines')}</legend>
        <div className='flex flex-col gap-5'>
          <div className='flex items-center gap-3 flex-wrap'>
            <Checkbox label={t('Common.sport')} index={index} discipline='sport' formContext={formContext} />
            <Checkbox label={t('Common.trad')} index={index} discipline='trad' formContext={formContext} />
            <Checkbox label={t('Common.bouldering')} index={index} discipline='bouldering' formContext={formContext} />
          </div>

          <div className='flex items-center gap-3 flex-wrap'>
            <Checkbox label={t('Common.aid')} index={index} discipline='aid' formContext={formContext} />
            <Checkbox label={t('Common.topRope')} index={index} discipline='tr' formContext={formContext} />
            <Checkbox label={t('Common.deepWaterSolo')} index={index} discipline='deepwatersolo' formContext={formContext} />
          </div>

          <div className='flex items-center gap-3 flex-wrap'>
            <Checkbox label={t('Common.mixed')} index={index} discipline='mixed' formContext={formContext} />
            <Checkbox label={t('Common.ice')} index={index} discipline='ice' formContext={formContext} />
            <Checkbox label={t('Common.snow')} index={index} discipline='snow' formContext={formContext} />
            <Checkbox label={t('Common.alpine')} index={index} discipline='alpine' formContext={formContext} />
          </div>

          <div className='self-end'>
            <button className='btn btn-link btn-sm' disabled={numberOfCheckedDisciplines === 0} onClick={clearAll}>{t('Edit.clear')}</button>
          </div>

          <div className='label-text-alt text-error'>
            {hasError && t('Edit.disciplineRequired')}
          </div>
        </div>

      </fieldset>

      <div className='mt-2'>
        <GradeInput formContext={formContext} index={index} gradeContext={gradeContext} />
      </div>
    </>
  )
}

/**
 * Checkbox for each discipline
 */
const Checkbox: React.FC<{ label: string, discipline: keyof ClimbDisciplineRecord } & Omit<FieldArrayInputProps, 'gradeContext'>> = ({ label, index, discipline, formContext }) => {
  const { register, control } = formContext

  const checked = useWatch({
    control,
    name: `${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines.${discipline}` as FieldPath<AddClimbsFormData>
  }) as boolean

  return (
    <label className={clx('cursor-pointer rounded-btn border px-2.5 py-1.5 flex items-center gap-2', checked ? 'border-base-content/80' : '')}>
      <input
        type='checkbox' className='checkbox'
        {...register(`${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines.${discipline}` as FieldPath<AddClimbsFormData>)}
      />
      <span className='uppercase text-sm select-none'>{label}</span>
    </label>
  )
}

/**
 * Grade textbox
 */
const GradeInput: React.FC<FieldArrayInputProps> = ({ formContext, index, gradeContext }) => {
  const t = useTranslations()

  const { control, formState: { errors }, setValue, getValues, clearErrors } = formContext

  const fieldName = `${CLIMB_ARRAY_FIELD_NAME}.${index}.grade` as FieldPath<AddClimbsFormData>
  const disciplines = useWatch({
    control,
    name: `${CLIMB_ARRAY_FIELD_NAME}.${index}.disciplines` as FieldPath<AddClimbsFormData>
  }) as ClimbDisciplineRecord

  const { rules: validationRules, scale: gradeScale, unsupportedMessage } = getGradeInputState(t, gradeContext, disciplines)
  useEffect(() => {
    if (unsupportedMessage != null) {
      if (getValues(fieldName) !== '') setValue(fieldName, '')
      clearErrors(fieldName)
    }
  }, [unsupportedMessage, fieldName, setValue, getValues, clearErrors])

  const disciplinesError = errors?.climbList?.[index]?.grade?.message as string
  const gradeScaleDisplay = unsupportedMessage != null
    ? t('Edit.unsupported')
    : gradeScale?.displayName?.toUpperCase() ?? t('Common.unknown')
  return (
    <div>
      <label className='label' htmlFor='grade'>
        <span className='label-text flex items-center gap-2'>
          {t('Common.grade')}
          <span className='badge badge-sm bg-base-300/60'>{t('Edit.context')}{gradeContext.toUpperCase()}</span>
          <span className='badge badge-sm bg-blue-300'>{t('Edit.scale')}{gradeScaleDisplay}</span>
        </span>
      </label>
      <BaseInput
        name={fieldName}
        formContext={formContext as unknown as UseFormReturn}
        registerOptions={validationRules}
        disabled={unsupportedMessage != null}
      />
      <label className='label'>
        {disciplinesError != null
          ? (
            <div className='label-text-alt text-error'>
              {disciplinesError}
            </div>)
          : unsupportedMessage != null
            ? (
              <div className='label-text-alt text-warning'>
                {unsupportedMessage}
              </div>
              )
            : null}
      </label>
    </div>
  )
}

interface GradeInputState {
  rules?: RulesType
  scale?: ReturnType<typeof getScale>
  unsupportedMessage?: string
}

const GRADE_DISCIPLINE_PRIORITY: Array<keyof ClimbDisciplineRecord> = [
  'tr',
  'sport',
  'trad',
  'bouldering',
  'deepwatersolo',
  'aid',
  'ice',
  'mixed',
  'alpine',
  'snow'
]

const getGradeInputState = (t: Translator, gradeContext: GradeContexts, disciplines: Partial<ClimbDisciplineRecord>): GradeInputState => {
  const gradescales = gradeContextToGradeScales?.[gradeContext]
  if (gradescales == null) {
    return { unsupportedMessage: t('Edit.unavailableGrades', { context: String(gradeContext) }) }
  }

  const selectedDiscipline = GRADE_DISCIPLINE_PRIORITY.find(discipline => disciplines?.[discipline] === true)
  if (selectedDiscipline == null) {
    return {}
  }

  const scaleId = gradescales[selectedDiscipline]
  const gradeScale = scaleId != null ? getScale(scaleId) : undefined
  if (gradeScale == null) {
    return { unsupportedMessage: t('Edit.unavailableDiscipline', { discipline: selectedDiscipline, context: gradeContext }) }
  }

  const isValidGrade = (userInput: string): string | undefined => {
    if (userInput == null || userInput === '') return undefined // possible to have unknown grade (Ex: route under development)
    const score = gradeScale.getScore(userInput)
    return Array.isArray(score) || score >= 0 ? undefined : t('Edit.invalidGrade')
  }

  return {
    scale: gradeScale,
    rules: {
      validate: {
        isValidGrade
      }
    }
  }
}
