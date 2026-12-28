'use client'
import { useTranslations } from 'next-intl'
import { useEffect, type JSX } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { useSession, signIn } from 'next-auth/react'
import { toast } from 'react-toastify'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr'

import { Input, TextArea } from '@/components/ui/form'
import useUserProfileCmd from '@/js/hooks/useUserProfileCmd'
import { BaseProfilePhotoUploader } from '@/components/media/BaseUploader'
import { ProfileImage } from '@/components/users/PublicProfile'
import { useUserGalleryStore } from '@/js/stores/useUserGalleryStore'

/**
 * A form for creating username (new user) or updating existing username.
 */
export const UpdateProfileForm: React.FC = () => {
  const t = useTranslations()
  const validationSchema = z
    .object({
      displayName: z
        .string()
        .max(30, { message: t('Account.displayLimit') })
        .nullish().or(z.literal('')),
      bio: z
        .string()
        .max(80, { message: t('Account.bioLimit') })
        .refine((text) => (text?.split(/\r\n|\r|\n/)?.length ?? 0) <= 3, { message: t('Account.lineLimit') })
        .nullish().or(z.literal('')),
      website: z
        .string()
        .url(t('Account.webAddress'))
        .nullish().or(z.literal(''))
    })

  type ValidationSchema = z.infer<typeof validationSchema>

  const session = useSession()

  const form = useForm<ValidationSchema>({
    mode: 'onChange',
    resolver: zodResolver(validationSchema)
  })
  const { handleSubmit, reset, formState: { isValid, isDirty, isSubmitting } } = form

  const accessToken = typeof session?.data?.accessToken === 'string' ? session.data.accessToken : undefined
  const { getUserPublicProfileByUuid, updatePublicProfileCmd } = useUserProfileCmd({ accessToken })

  const userUuid = session.data?.user.metadata.uuid

  const setAvatarUrl = useUserGalleryStore(store => store.setAvatarUrl)
  const avatarUrl = useUserGalleryStore(store => store.avatarUrl)

  useEffect(() => {
    if (userUuid != null) {
      const doAsync = async (): Promise<void> => {
        try {
          const profile = await getUserPublicProfileByUuid(userUuid)
          if (profile != null) {
            const { displayName, bio, website, avatar } = profile
            reset({ displayName, bio, website })
            if (avatar != null) {
              setAvatarUrl(avatar)
            }
          }
        } catch (error) {
          console.error('Error fetching user profile:', error)
          toast.error(t('Account.loadError'))
        }
      }
      void doAsync()
    }
  }, [userUuid])

  const submitHandler = async ({ displayName, bio, website }: ValidationSchema): Promise<void> => {
    if (userUuid == null) {
      // this shouldn't happend
      console.error('Unexpected error.  Submit button should have been disabled.')
      return
    }

    const successful = await updatePublicProfileCmd({
      userUuid,
      displayName: displayName ?? undefined,
      bio: bio ?? undefined,
      website: website ?? undefined
    })
    if (successful) {
      reset({
        displayName: displayName ?? '',
        bio: bio ?? '',
        website: website ?? ''
      })
      toast.info(t('Account.updated'))
    } else {
      toast.error(t('Common.unexpected'))
    }
  }

  useEffect(() => {
    if (session.status === 'unauthenticated') {
      signIn('auth0').catch((error) => {
        console.error('Failed to sign in:', error)
        toast.error(t('Account.loginError'))
      })
    }
  }, [session.status])

  useEffect(() => {
    const event = (e: Event): void => {
      if (isDirty) {
        e.preventDefault()
      }
    }
    window.addEventListener('beforeunload', event)
    return () => window.removeEventListener('beforeunload', event)
  }, [isDirty])

  const shouldDisableSubmit = !isValid || isSubmitting || !isDirty || userUuid == null
  return (
    <div className='w-full lg:max-w-md'>

      <h2 className='text-2xl font-bold mb-8'>{t('Account.edit')}</h2>

      {avatarUrl !== null && avatarUrl !== '' && <EditProfileImage avatar={avatarUrl} key={avatarUrl} />}

      <FormProvider {...form}>
        {/* eslint-disable-next-line */}
        <form onSubmit={handleSubmit(submitHandler)} className='flex flex-col gap-y-4'>
          <Input
            name='displayName'
            label={t('Account.displayName')}
            spellCheck={false}
            placeholder='Mary Jane'
            helper={t('Account.displayHelp')}
          />

          <TextArea
            name='bio'
            label={t('Account.bio')}
            spellCheck
            placeholder={t('Account.placeholder')}
            helper={t('Account.bioHelp')}
          />

          <Input
            name='website'
            label={t('Account.website')}
            spellCheck={false}
            placeholder='https://example.com'
            helper={t('Account.websiteHelp')}
          />

          <button
            type='submit'
            disabled={shouldDisableSubmit}
            className='mt-6 btn btn-primary btn-solid btn-block md:btn-wide'
          >{t('Account.save')}
          </button>
        </form>
      </FormProvider>
    </div>
  )
}

export const EditProfileImage = ({ avatar }: { avatar: string }): JSX.Element => {
  return (
    <div className='relative inline-block mb-6'>
      <BaseProfilePhotoUploader className='absolute bottom-1 right-1 bg-gray-800 bg-opacity-75 p-2 rounded-full transition-opacity duration-200 hover:bg-opacity-100 hover:scale-110 z-10 cursor-pointer'>
        <PencilSimpleIcon color='#FFFFFF' size={20} />
      </BaseProfilePhotoUploader>
      <ProfileImage avatar={avatar} />
    </div>
  )
}
