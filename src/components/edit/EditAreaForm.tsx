import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { useEffect, useState, type JSX } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import clx from 'classnames'
import { signIn, useSession } from 'next-auth/react'
import { toast } from 'react-toastify'

import { Input, TextArea } from '../ui/form'
import { AreaType, AreaUpdatableFieldsType, RulesType } from '../../js/types'
import { areaDesignationToForm, areaDesignationToDb, AreaTypeFormProp, AreaDesignationRadioGroup } from './form/AreaDesignationRadioGroup'
import useUpdateAreasCmd from '../../js/hooks/useUpdateAreasCmd'

export const LATLNG_PATTERN = /^\s*(?<lat>[-+]?(?:[1-8]?\d(?:\.\d+)?|90(?:\.0+)?))\s*,\s*(?<lng>[-+]?(?:180(?:\.0+)?|(?:1[0-7]\d|[1-9]?\d)(?:\.\d+)?))\s*$/

export const areaNameRules = (t: Translator): RulesType => ({
  required: t('Validation.nameRequired'),
  minLength: {
    value: 2,
    message: t('Validation.minTwo')
  },
  maxLength: {
    value: 120,
    message: t('Validation.maxName')
  }
})

export const areaLatlngRules = (t: Translator): RulesType => ({
  validate: {
    validLatLng:
    (v: string): string | undefined => {
      if ((v?.length ?? 0) === 0) return undefined
      return LATLNG_PATTERN.test(v) ? undefined : t('Editor.invalidCoordinates')
    }
  }
})

export const areaDescriptionRules = (t: Translator): RulesType => ({
  maxLength: {
    value: 10000,
    message: t('Editor.maximum')
  }
})

export const areaLocationRules = (t: Translator): RulesType => ({
  maxLength: {
    value: 10000,
    message: t('Editor.maximum')
  }
})

export interface ChildAreaBaseProps {
  areaUuid: string
  areaName: string
}

interface HtmlFormProps extends AreaUpdatableFieldsType {
  latlng: string
  areaType: AreaTypeFormProp
}

/**
 * @deprecated replaced by the new editArea page
 */
export default function AreaEditForm (props: AreaType & { formRef?: any }): JSX.Element {
  const t = useTranslations()
  const { uuid, areaName, shortCode, pathTokens, content: { description }, children, climbs, metadata, formRef } = props
  const { lat, lng } = metadata

  const session = useSession()
  useEffect(() => {
    if (session.status === 'unauthenticated') {
      void signIn('auth0') // send users to Auth0 login screen
    }
  }, [session])

  // Track submit count
  // react-hook-form has a similar prop but it gets reset when we call `form.reset()`
  const [submitCount, setSubmitCount] = useState(0)

  const { updateOneAreaCmd } = useUpdateAreasCmd({
    areaId: uuid,
    accessToken: session?.data?.accessToken as string,
    onUpdateCompleted: (data) => {
      setSubmitCount(old => old + 1)
    }
  })

  // React-hook-form declaration
  const form = useForm<HtmlFormProps>(
    {
      mode: 'onBlur',
      defaultValues: {
        areaName,
        shortCode,
        latlng: `${lat.toString()},${lng.toString()}`,
        areaType: areaDesignationToForm(metadata),
        description
      }
    })

  const { handleSubmit, formState: { isSubmitting, dirtyFields }, reset, getValues } = form

  const submitHandler = async ({ areaName, shortCode, latlng, isDestination, areaType, description }: HtmlFormProps): Promise<void> => {
    const { uuid } = props
    const [latStr, lngStr] = latlng.split(',')

    const doc = {
      ...(dirtyFields?.areaName === true && { areaName: getValues('areaName') ?? '' }),
      ...(dirtyFields?.shortCode === true && { shortCode: getValues('shortCode') }),
      ...(dirtyFields?.isDestination === true && { isDestination: getValues('isDestination') }),
      ...(dirtyFields?.areaType === true && canChangeAreaType && areaDesignationToDb(areaType)),
      ...(dirtyFields?.latlng === true && { ...{ lat: parseFloat(latStr), lng: parseFloat(lngStr) } }),
      ...(dirtyFields?.description === true && { description: getValues('description') })
    }

    const isEmptyDoc = Object.keys(doc).length === 0
    if (isEmptyDoc) {
      toast.warn(t('Feedback.noEdits'))
    } else {
      await updateOneAreaCmd({ ...doc, uuid })
      const values = Object.assign({}, doc, dirtyFields?.latlng === true ? { latlng } : undefined)
      reset(values, { keepValues: true })
    }
  }

  useEffect(() => {
    formRef.current = submitCount
  }, [submitCount])

  if (session.status !== 'authenticated') {
    return (
      <div>{t('Editor.checking')}</div>
    )
  }

  const MIN2PATTERN = /^[a-zA-Z0-9]*$/

  const isCountry = pathTokens.length === 1
  const canChangeAreaType = children.length === 0 && climbs.length === 0

  return (
    <FormProvider {...form}>
      {/* eslint-disable-next-line */}
      <form onSubmit={handleSubmit(submitHandler)} className='dialog-form-default'>
        <Input
          label={t('Editor.name')}
          name='areaName'
          placeholder={t('Edit.areaName')}
          disabled={isCountry}
          registerOptions={areaNameRules(t)}
        />
        <Input
          label={t('Editor.codeLabel')}
          name='shortCode'
          placeholder={t('Editor.code')}
          disabled={isCountry}
          registerOptions={{
            maxLength: 5,
            validate: {
              min2AlphaNumeric:
                (v: string): string | undefined => {
                  if (v.length === 0) return undefined
                  if (v.length < 2) return t('Editor.minimum')
                  return MIN2PATTERN.test(v) ? undefined : t('Editor.alphanumeric')
                }
            }
          }}
          className='uppercase'
        />
        <Input
          label={t('Editor.coordinateLabel')}
          name='latlng'
          placeholder={t('Editor.coordinates')}
          registerOptions={areaLatlngRules(t)}
        />
        <AreaDesignationRadioGroup disabled={!canChangeAreaType} />
        <TextArea
          label={t('Basecamp.descriptionLabel')}
          name='description'
          placeholder={t('Editor.areaDescription')}
          registerOptions={areaDescriptionRules(t)}
          rows={8}
        />
        <button
          className={
            clx('mt-4 btn btn-primary w-full',
              isSubmitting ? 'loading btn-disabled' : ''
            )
          }
          type='submit'
        >{t('Common.save')}
        </button>
      </form>
    </FormProvider>
  )
}
