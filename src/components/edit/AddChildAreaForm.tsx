import { useEffect, useState, useRef, type JSX } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import Link from 'next/link'
import clx from 'classnames'
import { signIn, useSession } from 'next-auth/react'
import { CheckBadgeIcon } from '@heroicons/react/24/outline'

import { AddAreaReturnType } from '../../js/graphql/gql/contribs'
import { SuccessAlert, AlertAction, ErrorAlert } from './alerts/Alerts'
import Input from '../ui/form/Input'
import useUpdateAreasCmd from '../../js/hooks/useUpdateAreasCmd'
import { AreaDesignationRadioGroup, areaDesignationToDb, AreaTypeFormProp } from './form/AreaDesignationRadioGroup'

export interface AddAreaFormProps {
  parentUuid: string
  parentName: string
  onSuccess?: () => void
}

type ProgressState = 'initial' | 'data-entry' | 'confirm'

/**
 * Add child area wizard.  Users must be authenticated.
 * @deprecated Replaced by the new editArea/[slug] dashboard
 */
export default function AddAreaForm ({ parentName, parentUuid, onSuccess }: AddAreaFormProps): JSX.Element {
  const session = useSession()
  const [step, setStep] = useState<ProgressState>('initial')
  const [newArea, setNewArea] = useState<AddAreaReturnType>()

  useEffect(() => {
    if (session.status === 'unauthenticated') {
      void signIn('auth0') // send users to Auth0 login screen
    }
    if (session.status === 'authenticated') {
      setStep('data-entry')
    }
  }, [session])

  const onAddSuccessHandler = (data: AddAreaReturnType): void => {
    setNewArea(data)
    setStep('confirm')
    if (onSuccess != null) onSuccess()
  }

  return (
    <div className='dialog-form-default'>
      {session.status !== 'authenticated' && <div>Checking authorization...</div>}
      {step === 'data-entry' &&
        <Step1
          parentName={parentName}
          parentUuid={parentUuid}
          onSuccess={onAddSuccessHandler}
        />}
      {step === 'confirm' &&
        <Step2
          areaId={newArea?.uuid ?? ''}
          areaName={newArea?.areaName ?? ''}
          onAddMore={() => setStep('data-entry')}
        />}
    </div>
  )
}

export interface ChildAreaBaseProps {
  parentUuid: string
  parentName: string
  formRef?: any
  onSuccess: (data: AddAreaReturnType) => void
}

interface NewAreaFormProps extends ChildAreaBaseProps {
  newAreaName: string
  shortCode: string
  areaType: AreaTypeFormProp
}

/**
 * Step 1: Prompt the user for area name.
 */
const Step1 = (props: ChildAreaBaseProps): JSX.Element => {
  const { parentUuid, parentName, onSuccess } = props

  const session = useSession()

  const { addOneAreaCmd } = useUpdateAreasCmd({
    areaId: parentUuid,
    accessToken: session?.data?.accessToken as string ?? '',
    onAddCompleted: onSuccess
  })

  // Form declaration
  const form = useForm<NewAreaFormProps>({
    mode: 'onSubmit',
    defaultValues: { newAreaName: '', shortCode: '', parentName }
  })

  const { handleSubmit, formState: { isSubmitting, isSubmitSuccessful }, setFocus } = form

  const submitHandler = async ({ newAreaName, areaType }: NewAreaFormProps): Promise<void> => {
    const { isBoulder, isLeaf } = areaDesignationToDb(areaType)
    await addOneAreaCmd({ name: newAreaName, parentUuid, isBoulder, isLeaf })
  }

  useEffect(() => {
    setFocus('newAreaName')
  }, [])

  return (
    <FormProvider {...form}>
      {/* eslint-disable-next-line */}
      <form onSubmit={handleSubmit(submitHandler)}>
        <Input
          label='Parent:'
          name='parentName'
          disabled
        />
        <Input
          label='Name: *'
          name='newAreaName'
          placeholder='New area name'
          registerOptions={{
            validate: {
              areNameValidator:
              (v: string): string | undefined => {
                if (v == null) return 'minimum 2 letters.'
                const length = v.trim().length
                if (length < 2) return 'Minimum 2 letters.'
                if (length > 3500) return 'Too long.  Maximuim 3500 letters.'
                if (v.trim().match(/^[@%\\^\\&\\(\\)\\-\\+\\=\\~\\`]/) != null) return 'First letter can\'t be: @ % ^ & ( ) - + = ~ `'
                return undefined
              }
            }
          }}
        />

        <AreaDesignationRadioGroup disabled={false} />

        <button
          disabled={isSubmitSuccessful || isSubmitting}
          className={
            clx('mt-12 btn btn-primary w-full',
              isSubmitting ? 'btn-disabled' : ''
            )
          }
          type='submit'
        >Add area
        </button>
      </form>
    </FormProvider>
  )
}

interface Step2Props {
  areaId: string
  areaName: string
  onAddMore: () => void
}

/**
 * Confirmation step.  Users have 3 options:
 * 1.  Close the popup dialog
 * 2.  Vist the newly added area
 * 3.  Return to the previous step and add another area
 */
const Step2 = ({ areaId, areaName, onAddMore }: Step2Props): JSX.Element => {
  const buttonRef = useRef<any>(undefined)
  useEffect(() => {
    buttonRef.current?.focus()
  })

  return (
    <div className='fadeinEffect flex flex-col items-center justify-center gap-4'>
      <CheckBadgeIcon className='stroke-success w-10 h-10' />
      <div className='text-center'>Area&nbsp;
        <AreaPageResolver uuid={areaId}>
          <span className='font-semibold link-accent'>
            {areaName}
          </span>
        </AreaPageResolver> added.  Thank you for your contribution!
      </div>
      <div className='mt-16 md:mt-8 flex items-center justify-center  gap-2 flex-wrap'>
        <button type='button' className='btn btn-solid btn-wide' onClick={onAddMore} ref={buttonRef}>Add more</button>
        <AreaPageResolver uuid={areaId}>
          <button className='btn btn-link'>View area</button>
        </AreaPageResolver>
      </div>
    </div>
  )
}

interface SuccessAlertProps extends AddAreaReturnType {
  onContinue: () => void
}

export const AddSucessAlert = ({ areaName, uuid, onContinue }: SuccessAlertProps): JSX.Element => {
  return (
    <SuccessAlert
      description={
        <span>Area&nbsp;
          <AreaPageResolver uuid={uuid}>
            <span className='font-semibold link-accent'>
              {areaName}
            </span>
          </AreaPageResolver> added.  Thank you for your contribution!
        </span>
      }
    >
      <AlertAction className='btn btn-solid btn-sm' onClick={onContinue}>
        Add more
      </AlertAction>
      <AreaPageResolver uuid={uuid}>
        <button className='btn btn-outline btn-sm'>View area</button>
      </AreaPageResolver>
    </SuccessAlert>
  )
}

interface AreaPageResolverProps {
  uuid: string
  children: JSX.Element
}

const AreaPageResolver = ({ uuid, children }: AreaPageResolverProps): JSX.Element => {
  return (
    <Link
      href={`/areas/${uuid}`}
      target='_blank'
      rel='noreferrer'
      onClick={e => e.stopPropagation()}
    >
      {children}
    </Link>
  )
}

interface ErrorAlertProps {
  message: string
}

export const AddErrorAlert = ({ message }: ErrorAlertProps): JSX.Element => {
  return (
    <ErrorAlert
      description={
        <span>
          {friendlifyErrorMesage(message)}
          <span><br />Click Ok and try again.</span>
        </span>
      }
    />
  )
}

const friendlifyErrorMesage = (msg: string): string => {
  console.log('#error', msg)
  if (msg.startsWith('E11000')) {
    return 'An area with the same name already exists.'
  }
  // TODO:  account for other errors?
  return msg
}
