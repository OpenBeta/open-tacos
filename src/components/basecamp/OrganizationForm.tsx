import { useTranslations } from 'next-intl'
import { Input, TextArea, Select } from '../ui/form'
import { useForm, FormProvider } from 'react-hook-form'
import { OrganizationType, OrgType, OrganizationEditableFieldsType, RulesType } from '../../js/types'
import clx from 'classnames'
import { graphqlClient } from '../../js/graphql/Client'
import { useMutation } from '@apollo/client'
import { useSession } from 'next-auth/react'
import {
  MUTATION_ADD_ORGANIZATION,
  MUTATION_UPDATE_ORGANIZATION,
  QUERY_ORGANIZATIONS,
  AddOrganizationProps,
  UpdateOrganizationProps
} from '../../js/graphql/gql/organization'
import { toast } from 'react-toastify'
import { uuidValidation, conjoinedStringToArray } from './utils'

import type { JSX } from 'react'

interface HtmlFormProps extends OrganizationEditableFieldsType {
  conjoinedAssociatedAreaIds: string // Form will return one large conjoined string
  conjoinedExcludedAreaIds: string // Form will return one large conjoined string
  orgId: string
  orgType: OrgType
}

interface OrganizationFormProps {
  existingOrg: OrganizationType | null
  onClose: () => void
}

/*
 * Form for creating and updating organzations.
 * When existingOrg is null, form creates new org.
 * When not null, form updates the existingOrg instead.
*/
export default function OrganizationForm ({ existingOrg, onClose }: OrganizationFormProps): JSX.Element {
  const t = useTranslations()
  const displayNameRules: RulesType = {
    required: t('Basecamp.required'),
    minLength: {
      value: 2,
      message: t('Validation.minTwo')
    }
  }

  const session = useSession()
  const [addOrganization] = useMutation<{ addOrganization: OrganizationType }, { input: AddOrganizationProps }>(
    MUTATION_ADD_ORGANIZATION, {
      client: graphqlClient,
      errorPolicy: 'none',
      refetchQueries: [{
        query: QUERY_ORGANIZATIONS,
        variables: {
          sort: { updatedAt: -1 },
          limit: 20
        }
      }]
    }
  )
  const [updateOrganization] = useMutation<{ updateOrganization: OrganizationType }, { input: UpdateOrganizationProps }>(
    MUTATION_UPDATE_ORGANIZATION, {
      client: graphqlClient,
      errorPolicy: 'none',
      refetchQueries: [{
        query: QUERY_ORGANIZATIONS,
        variables: {
          sort: { updatedAt: -1 },
          limit: 20
        }
      }]
    }
  )
  // React-hook-form declaration
  const form = useForm<HtmlFormProps>({
    mode: 'onBlur',
    defaultValues: {
      displayName: existingOrg?.displayName ?? '',
      orgType: existingOrg?.orgType ?? OrgType.LOCAL_CLIMBING_ORGANIZATION,
      conjoinedAssociatedAreaIds: existingOrg?.associatedAreaIds?.join(', ') ?? '',
      conjoinedExcludedAreaIds: existingOrg?.excludedAreaIds?.join(', ') ?? '',
      description: existingOrg?.content?.description ?? '',
      website: existingOrg?.content?.website ?? '',
      email: existingOrg?.content?.email ?? '',
      instagramLink: existingOrg?.content?.instagramLink ?? '',
      donationLink: existingOrg?.content?.donationLink ?? '',
      hardwareReportLink: existingOrg?.content?.hardwareReportLink ?? '',
      facebookLink: existingOrg?.content?.facebookLink ?? ''
    }
  })

  const { handleSubmit, formState: { isSubmitting, dirtyFields } } = form

  /**
   * Routes to addOrganization or updateOrganization GraphQL calls
   * based on whether there was an existing org to update or not.
   * @param formProps Data populated by the user in the form
   * @returns
   */
  const submitHandler = async ({
    orgType,
    displayName,
    conjoinedAssociatedAreaIds,
    conjoinedExcludedAreaIds,
    website,
    email,
    donationLink,
    facebookLink,
    instagramLink,
    hardwareReportLink,
    description
  }: HtmlFormProps): Promise<void> => {
    const dirtyEditableFields: OrganizationEditableFieldsType = {
      ...(dirtyFields?.displayName === true && { displayName }),
      ...(dirtyFields?.conjoinedAssociatedAreaIds === true && { associatedAreaIds: conjoinedStringToArray(conjoinedAssociatedAreaIds) }),
      ...(dirtyFields?.conjoinedExcludedAreaIds === true && { excludedAreaIds: conjoinedStringToArray(conjoinedExcludedAreaIds) }),
      ...(dirtyFields?.website === true && { website }),
      ...(dirtyFields?.email === true && { email }),
      ...(dirtyFields?.donationLink === true && { donationLink }),
      ...(dirtyFields?.facebookLink === true && { facebookLink }),
      ...(dirtyFields?.instagramLink === true && { instagramLink }),
      ...(dirtyFields?.hardwareReportLink === true && { hardwareReportLink }),
      ...(dirtyFields?.description === true && { description })
    }
    try {
      if (existingOrg == null) {
        const input: AddOrganizationProps = {
          orgType,
          ...dirtyEditableFields
        }
        const res = await addOrganization({
          variables: { input },
          context: {
            headers: {
              authorization: `Bearer ${session?.data?.accessToken as string ?? ''}`
            }
          }
        })
        if (res.errors != null) {
          toast.error(t('Feedback.unexpected', { message: res.errors[0]?.message ?? t('Common.unknownError') }))
          return
        }
      } else {
        const input: UpdateOrganizationProps = {
          orgId: existingOrg.orgId,
          ...dirtyEditableFields
        }
        const res = await updateOrganization({
          variables: { input },
          context: {
            headers: {
              authorization: `Bearer ${session?.data?.accessToken as string ?? ''}`
            }
          }
        })
        if (res.errors != null) {
          toast.error(t('Feedback.unexpected', { message: res.errors[0]?.message ?? t('Common.unknownError') }))
          return
        }
      }
      onClose()
    } catch (error) {
      toast.error(t('Feedback.unexpected', { message: error instanceof Error ? error.message : t('Common.unknownError') }))
    }
  }

  return (
    <div className='px-8 pt-12 pb-4 flex flex-row flex-wrap'>
      <div className='basis-1/3 shink-0 grow min-w-[10em] pr-4'>
        <h2>{t('Basecamp.organizationEditor')}</h2>
        {existingOrg !== null && ( // Id, OrgId, OrgTypes are immutable and only exist during updating.
          <div className='mt-4'>
            <div className='mt-4 break-words'>
              <h4>{t('Basecamp.organizationType')}</h4>
              <p className='text-xs'>{existingOrg.orgType}</p>
            </div>
            <div className='mt-4'>
              <h4>{t('Basecamp.organizationId')}</h4>
              <p className='text-xs'>{existingOrg.orgId}</p>
            </div>
          </div>
        )}
      </div>
      <div className='basis-2/3 grow'>
        <FormProvider {...form}>
          {/* eslint-disable-next-line */}
          <form onSubmit={handleSubmit(submitHandler)} className='min-w-[16em]'>
            <Input
              label={t('Basecamp.displayNameLabel')}
              name='displayName'
              placeholder={t('Basecamp.example')}
              registerOptions={displayNameRules}
            />
            {existingOrg == null &&
              <Select
                label={t('Basecamp.typeLabel')}
                name='orgType'
                options={['LOCAL_CLIMBING_ORGANIZATION']}
                displayName={() => t('Basecamp.localOrg')}
                defaultOption='LOCAL_CLIMBING_ORGANIZATION'
              />}
            <TextArea
              label={t('Basecamp.descriptionLabel')}
              name='description'
              placeholder={t('Basecamp.sampleDescription')}
              rows={2}
            />
            <Input
              label={t('Basecamp.associated')}
              name='conjoinedAssociatedAreaIds'
              placeholder='49017dad-7baf-5fde-8078-f3a4b1230bbb, 59e17fad-6bb8-de47-aa80-bba4b1a29be1'
              registerOptions={uuidValidation(t)}
            />
            <Input
              label={t('Basecamp.excluded')}
              labelAlt={t('Basecamp.excludedHelp')}
              name='conjoinedExcludedAreaIds'
              placeholder='88352d11-eb85-5fde-8078-889bb1230b11'
              registerOptions={uuidValidation(t)}
            />
            <Input
              label={t('Basecamp.emailLabel')}
              name='email'
              placeholder='admin@climbingorg.com'
            />
            <Input
              label={t('Basecamp.website')}
              name='website'
              placeholder='https://www.climbingorg.com'
            />
            <Input
              label='Instagram:'
              name='instagramLink'
              placeholder='https://www.instagram.com/climbingorg'
            />
            <Input
              label='Facebook:'
              name='facebookLink'
              placeholder='https://www.facebook.com/climbingorg'
            />
            <Input
              label={t('Basecamp.report')}
              name='hardwareReportLink'
              placeholder='https://www.climbingorg.com/reporthardware'
            />
            <Input
              label={t('Basecamp.donate')}
              name='donationLink'
              placeholder='https://www.climbingorg.com/donate'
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
      </div>
    </div>
  )
}
