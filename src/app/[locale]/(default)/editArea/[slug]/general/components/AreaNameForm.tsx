'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import { ValidationValueMessage } from 'react-hook-form'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { DashboardInput } from '@/components/ui/form/Input'
import useUpdateAreasCmd from '@/js/hooks/useUpdateAreasCmd'
import { areaNameRules } from '@/components/edit/EditAreaForm'
import { decodeHtmlEntities } from '@/js/utils'

export const AreaNameForm: React.FC<{ initialValue: string, uuid: string }> = ({ uuid, initialValue }) => {
  const t = useTranslations()
  const session = useSession({ required: true })
  const { updateOneAreaCmd } = useUpdateAreasCmd({
    areaId: uuid,
    accessToken: session?.data?.accessToken as string
  }
  )

  const maxLengthValidation = areaNameRules(t).maxLength as ValidationValueMessage

  return (
    <SingleEntryForm<{ areaName: string }>
      title={t('Edit.areaName')}
      initialValues={{ areaName: decodeHtmlEntities(initialValue) }}
      submitHandler={async ({ areaName }) => {
        await updateOneAreaCmd({ areaName })
      }}
      helperText={t('Edit.characterLimit', { count: maxLengthValidation.value.toString() })}
    >
      <DashboardInput
        name='areaName'
        label={t('Edit.areaNameHint')}
        registerOptions={areaNameRules(t)}
        className='w-full'
      />
    </SingleEntryForm>
  )
}
