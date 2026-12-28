'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import { ValidationValueMessage } from 'react-hook-form'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { DashboardInput } from '@/components/ui/form/Input'
import useUpdateClimbsCmd from '@/js/hooks/useUpdateClimbsCmd'
import { decodeHtmlEntities } from '@/js/utils'
import { climbNameRules } from '../validation'

export const ClimbNameForm: React.FC<{ initialValue: string, uuid: string, parentId: string }> = ({ uuid, initialValue, parentId }) => {
  const t = useTranslations()
  const session = useSession({ required: true })

  const { updateClimbCmd } = useUpdateClimbsCmd({
    parentId,
    accessToken: session?.data?.accessToken as string
  }
  )

  const maxLengthValidation = climbNameRules(t).maxLength as ValidationValueMessage

  return (
    <SingleEntryForm<{ climbName: string }>
      title={t('Common.climbName')}
      initialValues={{ climbName: decodeHtmlEntities(initialValue) }}
      submitHandler={async ({ climbName }) => {
        const input = {
          parentId,
          changes: [{ id: uuid, name: climbName }]
        }
        await updateClimbCmd(input)
      }}
      helperText={t('Edit.characterLimit', { count: maxLengthValidation.value.toString() })}
    >
      <DashboardInput
        name='climbName'
        label={t('Edit.climbNameHint')}
        registerOptions={climbNameRules(t)}
        className='w-full'
      />
    </SingleEntryForm>
  )
}
