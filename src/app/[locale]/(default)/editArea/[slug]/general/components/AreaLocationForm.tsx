'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { areaLocationRules } from '@/components/edit/EditAreaForm'
import useUpdateAreasCmd from '@/js/hooks/useUpdateAreasCmd'
import { MarkdownTextArea } from '@/components/ui/form/MarkdownTextArea'

/**
 * Area location edit form
 * @param param0
 * @returns
 */
export const AreaLocationForm: React.FC<{ initialValue: string, uuid: string }> = ({ initialValue, uuid }) => {
  const t = useTranslations()
  const session = useSession({ required: true })
  const { updateOneAreaCmd } = useUpdateAreasCmd(
    {
      areaId: uuid,
      accessToken: session?.data?.accessToken as string
    }
  )

  return (
    <SingleEntryForm<{ areaLocation: string }>
      title={t('Common.location')}
      helperText={t('Edit.markdown')}
      initialValues={{ areaLocation: initialValue }}
      submitHandler={async ({ areaLocation }) => {
        await updateOneAreaCmd({ areaLocation })
      }}
    >
      <MarkdownTextArea
        initialValue={initialValue}
        name='areaLocation'
        label={t('Edit.describeLocation')}
        rules={areaLocationRules(t)}
      />
    </SingleEntryForm>
  )
}
