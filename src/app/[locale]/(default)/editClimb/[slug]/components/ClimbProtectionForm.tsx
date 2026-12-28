'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { climbProtectionRules } from '../validation'
import useUpdateClimbsCmd from '@/js/hooks/useUpdateClimbsCmd'
import { MarkdownTextArea } from '@/components/ui/form/MarkdownTextArea'

export const ClimbProtectionForm: React.FC<{ initialValue: string, uuid: string, parentId: string }> = ({ initialValue, uuid, parentId }) => {
  const t = useTranslations()
  const session = useSession({ required: true })
  const { updateClimbCmd } = useUpdateClimbsCmd(
    {
      parentId,
      accessToken: session?.data?.accessToken as string
    }
  )

  return (
    <SingleEntryForm<{ protection: string }>
      title={t('Area.protection')}
      helperText={t('Edit.markdown')}
      initialValues={{ protection: initialValue }}
      submitHandler={async ({ protection }) => {
        const input = {
          parentId,
          changes: [{ id: uuid, protection }]
        }
        await updateClimbCmd(input)
      }}
    >
      <MarkdownTextArea
        initialValue={initialValue}
        name='protection'
        label={t('Edit.describeProtection')}
        rules={climbProtectionRules(t)}
      />
    </SingleEntryForm>
  )
}
