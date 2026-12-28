import { useTranslations } from 'next-intl'
import clx from 'classnames'
import { useFormContext } from 'react-hook-form'

import type { JSX } from 'react'

export interface FormSaveActionProps {
  editMode: boolean
  cache: any
  onReset: Function
}

/**
 * A reusable Reset and Save button bar to be used with react-hook-form
 */
export function FormSaveAction ({ editMode, cache, onReset }: FormSaveActionProps): JSX.Element | null {
  const t = useTranslations()
  const { formState: { isDirty, isSubmitting, isValid }, reset } = useFormContext()

  if (!editMode) return null

  return (
    <div className='bg-base-100 flex justify-center flex-wrap-reverse lg:flex-nowrap gap-x-8 gap-y-4 px-4 lg:pr-0'>
      <button
        disabled={!isDirty}
        className={clx('bg-opacity-80 btn btn-md btn-link', isDirty ? '' : 'no-underline')}
        type='button'
        onClick={() => {
          reset({ ...cache }, { keepValues: false })
          onReset()
        }}
      >
        {t('Common.reset')}
      </button>
      <button
        type='submit'
        disabled={!isValid || isSubmitting || !isDirty}
        className={clx('btn btn-primary btn-solid btn-md btn-block md:btn-wide', isSubmitting ? 'animate-pulse' : '')}
      >
        {isSubmitting ? t('Editor.saving') : t('Common.save')}
      </button>
    </div>
  )
}
