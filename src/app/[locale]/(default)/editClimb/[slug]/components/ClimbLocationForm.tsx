'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { climbLocationRules } from '../validation'
import useUpdateClimbsCmd from '@/js/hooks/useUpdateClimbsCmd'
import { MarkdownTextArea } from '@/components/ui/form/MarkdownTextArea'

export const ClimbLocationForm: React.FC<{ initialValue: string, uuid: string, parentId: string }> = ({ initialValue, uuid, parentId }) => {
  const t = useTranslations()
  const session = useSession({ required: true })
  const { updateClimbCmd } = useUpdateClimbsCmd(
    {
      parentId,
      accessToken: session?.data?.accessToken as string
    }
  )

  return (
    <SingleEntryForm<{ location: string }>
      title={t('Common.location')}
      helperText={t('Edit.markdown')}
      initialValues={{ location: initialValue }}
      submitHandler={async ({ location }) => {
        const input = {
          parentId,
          changes: [{ id: uuid, location }]
        }
        await updateClimbCmd(input)
      }}
    >
      <MarkdownTextArea
        initialValue={initialValue}
        name='location'
        label={t('Edit.describeLocation')}
        rules={climbLocationRules(t)}
      />
    </SingleEntryForm>
  )
}
