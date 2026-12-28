import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { useEffect, useState, useRef, type JSX } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { Link } from '@/i18n/navigation'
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
  const t = useTranslations()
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
      {session.status !== 'authenticated' && <div>{t('Editor.checking')}</div>}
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
  const t = useTranslations()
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
          label={t('Editor.parent')}
          name='parentName'
          disabled
        />
        <Input
          label={t('Editor.nameRequired')}
          name='newAreaName'
          placeholder={t('Editor.newName')}
          registerOptions={{
            validate: {
              areNameValidator:
              (v: string): string | undefined => {
                if (v == null) return t('Editor.minLetters')
                const length = v.trim().length
                if (length < 2) return t('Editor.minLength')
                if (length > 3500) return t('Editor.tooLong')
                if (v.trim().match(/^[@%\\^\\&\\(\\)\\-\\+\\=\\~\\`]/) != null) return t('Editor.invalidFirst')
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
        >{t('Editor.addArea')}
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
  const t = useTranslations()
  const buttonRef = useRef<any>(undefined)
  useEffect(() => {
    buttonRef.current?.focus()
  })

  return (
    <div className='fadeinEffect flex flex-col items-center justify-center gap-4'>
      <CheckBadgeIcon className='stroke-success w-10 h-10' />
      <div className='text-center'>{t.rich('Editor.thanks', {
        name: areaName,
        link: chunks => <AreaPageResolver uuid={areaId}><span className='font-semibold link-accent'>{chunks}</span></AreaPageResolver>
      })}
      </div>
      <div className='mt-16 md:mt-8 flex items-center justify-center  gap-2 flex-wrap'>
        <button type='button' className='btn btn-solid btn-wide' onClick={onAddMore} ref={buttonRef}>{t('Editor.addMore')}</button>
        <AreaPageResolver uuid={areaId}>
          <button className='btn btn-link'>{t('Editor.viewArea')}</button>
        </AreaPageResolver>
      </div>
    </div>
  )
}

interface SuccessAlertProps extends AddAreaReturnType {
  onContinue: () => void
}

export const AddSucessAlert = ({ areaName, uuid, onContinue }: SuccessAlertProps): JSX.Element => {
  const t = useTranslations()
  return (
    <SuccessAlert
      description={
        <span>{t.rich('Editor.thanks', {
          name: areaName,
          link: chunks => <AreaPageResolver uuid={uuid}><span className='font-semibold link-accent'>{chunks}</span></AreaPageResolver>
        })}
        </span>
      }
    >
      <AlertAction className='btn btn-solid btn-sm' onClick={onContinue}>
        {t('Editor.addMore')}
      </AlertAction>
      <AreaPageResolver uuid={uuid}>
        <button className='btn btn-outline btn-sm'>{t('Editor.viewArea')}</button>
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
  const t = useTranslations()
  return (
    <ErrorAlert
      description={
        <span>
          {friendlyError(t, message)}
          <span><br />{t('Editor.tryAgain')}</span>
        </span>
      }
    />
  )
}

const friendlyError = (t: Translator, msg: string): string => {
  console.log('#error', msg)
  if (msg.startsWith('E11000')) {
    return t('Editor.duplicate')
  }
  // TODO:  account for other errors?
  return msg
}
