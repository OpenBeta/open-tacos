'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { climbDescriptionRules } from '../validation'
import useUpdateClimbsCmd from '@/js/hooks/useUpdateClimbsCmd'
import { MarkdownTextArea } from '@/components/ui/form/MarkdownTextArea'

export const ClimbDescriptionForm: React.FC<{ initialValue: string, uuid: string, parentId: string }> = ({ initialValue, uuid, parentId }) => {
  const t = useTranslations()
  const session = useSession({ required: true })
  const { updateClimbCmd } = useUpdateClimbsCmd(
    {
      parentId,
      accessToken: session?.data?.accessToken as string
    }
  )

  return (
    <SingleEntryForm<{ description: string }>
      title={t('Common.description')}
      helperText={t('Edit.markdown')}
      initialValues={{ description: initialValue }}
      submitHandler={async ({ description }) => {
        const input = {
          parentId,
          changes: [{ id: uuid, description }]
        }
        await updateClimbCmd(input)
      }}
    >
      <MarkdownTextArea
        initialValue={initialValue}
        name='description'
        label={t('Edit.describeClimb')}
        rules={climbDescriptionRules(t)}
      />
    </SingleEntryForm>
  )
}
