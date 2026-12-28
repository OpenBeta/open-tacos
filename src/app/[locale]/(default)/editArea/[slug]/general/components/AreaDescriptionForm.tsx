'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'

import { SingleEntryForm } from '@/app/[locale]/(default)/components/AreaAndClimb/SingleEntryForm'
import { areaDescriptionRules } from '@/components/edit/EditAreaForm'
import useUpdateAreasCmd from '@/js/hooks/useUpdateAreasCmd'
import { MarkdownTextArea } from '@/components/ui/form/MarkdownTextArea'

/**
 * Area description edit form
 * @param param0
 * @returns
 */
export const AreaDescriptionForm: React.FC<{ initialValue: string, uuid: string }> = ({ initialValue, uuid }) => {
  const t = useTranslations()
  const session = useSession({ required: true })
  const { updateOneAreaCmd } = useUpdateAreasCmd(
    {
      areaId: uuid,
      accessToken: session?.data?.accessToken as string
    }
  )

  return (
    <SingleEntryForm<{ description: string }>
      title={t('Common.description')}
      helperText={t('Edit.markdown')}
      initialValues={{ description: initialValue }}
      submitHandler={async ({ description }) => {
        await updateOneAreaCmd({ description })
      }}
    >
      <MarkdownTextArea
        initialValue={initialValue}
        name='description'
        label={t('Edit.describeArea')}
        rules={areaDescriptionRules(t)}
      />
    </SingleEntryForm>
  )
}
