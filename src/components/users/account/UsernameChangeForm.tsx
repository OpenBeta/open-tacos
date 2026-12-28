'use client'
import { useDateLocale } from '@/i18n/useDateLocale'
import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { useEffect, useState } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { useSession, signIn } from 'next-auth/react'
import { useRouter } from '@/i18n/navigation'
import { QuestionIcon } from '@phosphor-icons/react/dist/ssr'
import { toast } from 'react-toastify'
import { formatDistanceToNowStrict } from 'date-fns'

import { Input } from '@/components/ui/form'
import { RulesType, Username } from '@/js/types'
import useUserProfileCmd from '@/js/hooks/useUserProfileCmd'
import Tooltip from '@/components/ui/Tooltip'

const specialWords = /openbeta|0penbeta|admin|adm1n|null|undefined/i
const validUsername = /^[a-zA-Z0-9]+([_\\.-]?[a-zA-Z0-9])*$/i
const whitespace = /[\s]+/g
const endsWithSeparators = /[_\\.-]+$/i
const beginsWithSeparators = /^[_\\.-]+/i
const muiltipleSeparators = /[_\\.-]{2,}/i

export const usernameRules = (t: Translator): RulesType => ({
  required: t('Account.required'),
  minLength: {
    value: 2,
    message: t('Account.minimum')
  },
  maxLength: {
    value: 30,
    message: t('Account.maximum')
  },
  validate: {
    formatCheck: (v: string): string | undefined => {
      if (v.length === 0) return undefined
      if (whitespace.test(v)) {
        return t('Account.alphanumeric')
      }
      if (endsWithSeparators.test(v)) {
        return t('Account.end')
      }
      if (beginsWithSeparators.test(v)) {
        return t('Account.start')
      }
      if (muiltipleSeparators.test(v)) {
        return t('Account.separators')
      }
      if (specialWords.test(v)) {
        return t('Account.reserved')
      }
      return validUsername.test(v) ? undefined : t('Account.invalid')
    }
  }

})

interface FormProps {
  username: string
}

/**
 * A form for creating username (new user) or updating existing username.
 */
export const UsernameChangeForm: React.FC = () => {
  const t = useTranslations()
  const session = useSession()
  const router = useRouter()

  const accessToken = typeof session?.data?.accessToken === 'string' ? session.data.accessToken : undefined
  const { getUsernameById, updateUsername, doesUsernameExist } = useUserProfileCmd({ accessToken, onLookupError: () => toast.error(t('Account.contact')) })

  const [isNewUser, setNewUser] = useState(false)
  const [initials, setInitials] = useState<Username | undefined>()
  const [availabilityMessage, setAvailabilityMessage] = useState<string | undefined>()

  const userUuid = session.data?.user.metadata.uuid
  const email = session.data?.user.email
  const avatar = session.data?.user.image

  const form = useForm<FormProps>({
    mode: 'onChange',
    defaultValues: { username: initials?.username },
    delayError: 500
  })

  const { handleSubmit, reset, watch, setError, clearErrors, formState: { isValid, isDirty, isSubmitting, isSubmitSuccessful } } = form

  const submitHandler = async ({ username }: FormProps): Promise<void> => {
    if (userUuid == null) {
      return
    }
    try {
      await updateUsername({
        userUuid,
        username,
        ...(isNewUser && email != null && { email }), // email is required for new users
        ...(isNewUser && avatar != null && { avatar }) // get Auth0 avatar for new users
      })
      toast.info(t('Account.usernameUpdated'))
      await router.push(`/u/${username}`)
    } catch (e) {
      console.error(e)
      reset()
      toast.error(t('Common.unexpected'))
    }
  }

  const username = watch('username')

  useEffect(() => {
    if (session.status === 'unauthenticated') {
      signIn('auth0').catch((error) => {
        console.error('Failed to sign in:', error)
        toast.error(t('Account.loginError'))
      })
    }
  }, [session.status])

  useEffect(() => {
    if (!isDirty || !isValid || username == null || username.trim() === '') {
      setAvailabilityMessage(undefined)
      return
    }
    let cancelled = false
    clearErrors('username')
    setAvailabilityMessage(t('Account.checking'))
    const timeoutId = setTimeout(() => {
      doesUsernameExist(username)
        .then(value => {
          if (cancelled) return
          if (value === 'error') {
            setAvailabilityMessage(undefined)
            setError('username', { type: 'custom', message: t('Account.support') })
            return
          }
          if (value) {
            setAvailabilityMessage(undefined)
            setError('username', { type: 'custom', message: t('Account.taken') })
          } else {
            clearErrors('username')
            setAvailabilityMessage(t('Account.available'))
          }
        })
        .catch((error) => {
          if (cancelled) return
          console.error('Error checking username availability:', error)
          setAvailabilityMessage(undefined)
          setError('username', { type: 'custom', message: t('Account.support') })
        })
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timeoutId)
    }
  }, [username, isDirty, isValid])

  useEffect(() => {
    const uuid = session.data?.user.metadata.uuid ?? null
    // Auth0 session data is refreshed every time we switch browser tabs.
    // Perform additional checks to prevent excessive API calls.
    if (uuid != null && uuid !== initials?.userUuid) {
      getUsernameById({ userUuid: uuid })
        .then(value => {
          if (value == null) {
            setNewUser(true)
          } else {
            setInitials({
              userUuid: uuid,
              username: value.username,
              lastUpdated: value.lastUpdated
            })
            reset({ username: value.username })
          }
        })
        .catch((error) => {
          console.error('Error fetching username:', error)
          toast.error(t('Account.usernameError'))
        })
    }
  }, [session.data?.user.metadata.uuid])

  const shouldDisableSumit = !isValid || isSubmitting || !isDirty || userUuid == null || isSubmitSuccessful
  return (
    <div className='w-full lg:max-w-md'>
      {isNewUser
        ? (<h2 className='text-2xl font-bold mb-8'>{t('Account.create')}</h2>)
        : (
          <>
            <h2 className='text-2xl font-bold mb-8'>{t('Auth.username')}</h2>
          </>)}
      <FormProvider {...form}>
        {/* eslint-disable-next-line */}
        <form onSubmit={handleSubmit(submitHandler)} className='flex flex-col gap-y-6'>
          {initials != null && <CurrentUsername {...initials} />}
          <Input
            name='username'
            label={t('Account.newUsername')}
            unitLabel='https://openbeta.io/u/'
            unitLabelPlacement='left'
            affixClassname='font-light bg-base-100 pl-1 pr-1 hidden md:inline-flex lg:text-lg'
            className='pl-1 text-lg font-medium'
            spellCheck={false}
            labelAlt={<TooltipComponent />}
            placeholder='coolbean2023'
            registerOptions={usernameRules(t)}
            helper={availabilityMessage}
          />

          <button
            type='submit'
            disabled={shouldDisableSumit}
            className='mt-6 btn btn-primary btn-solid btn-block md:btn-wide'
          >{t('Account.save')}
          </button>
        </form>
      </FormProvider>
    </div>
  )
}

const TooltipComponent: React.FC = () => {
  const t = useTranslations()
  return (
    <Tooltip
      content={
        <div className='p-2'>
          <div className='font-semibold'>{t('Account.tips')}</div>
          <ul className='list-disc px-2 space-y-1'>
            <li>{t('Account.allowed')}</li>
            <li>{t('Account.separatorsHelp')} <em>crimps_for_life</em> <em>mary.jane</em></li>
            <li>{t('Account.frequency')}</li>
          </ul>
        </div>
    }
    >
      <QuestionIcon className='text-info w-5 h-5' />
    </Tooltip>
  )
}

const CurrentUsername: React.FC<Username> = ({ lastUpdated, username }) => {
  const locale = useDateLocale()
  const t = useTranslations()
  return (
    <div className='form-control'>
      <div className='label'>
        <span className='label-text font-semibold'>{t('Account.current')}</span>
        {lastUpdated != null && <span className='label-text-alt text-base-300'>{t('Common.updated')} {formatDistanceToNowStrict(lastUpdated, { locale, addSuffix: true })}</span>}
      </div>
      <div className='input input-bordered bg-base-200 cursor-not-allowed font-medium text-base-content/70'>
        {username}
      </div>
    </div>
  )
}
