import { FormProvider, useForm } from 'react-hook-form'

import type { JSX } from 'react'

interface FormProps {
  onSubmit: (data: any) => void
  children: JSX.Element | JSX.Element[]
  defaultValues?: any
}

export const Form = ({ onSubmit, defaultValues, children }: FormProps): JSX.Element => {
  const form = useForm({ defaultValues })
  const { handleSubmit, reset } = form
  return (
    <FormProvider {...form}>
      {/* eslint-disable-next-line */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {children}
        <button type='submit'>OK</button>
        <button
          type='reset' onClick={() =>
            reset()}
        >Reset
        </button>
      </form>
    </FormProvider>
  )
}
