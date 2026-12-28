import { useTranslations } from 'next-intl'
import { CheckBadgeIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { ReactNode, type JSX } from 'react'
import { LeanAlert, AlertAction } from '../../ui/micro/AlertDialogue'

export const SuccessAlert: React.FC<any> = ({ description, children }) => {
  const t = useTranslations()
  return (
    <LeanAlert
      closeOnEsc={false}
      icon={<CheckBadgeIcon className='stroke-success w-10 h-10' />}
      title={t('Common.success')}
      description={description}
    >
      {children}
    </LeanAlert>
  )
}

interface ErrorAlertProps {
  description: ReactNode
  children?: ReactNode
}
export const ErrorAlert = ({ description, children }: ErrorAlertProps): JSX.Element => {
  const t = useTranslations()
  return (
    <LeanAlert
      closeOnEsc={false}
      icon={<ExclamationCircleIcon className='stroke-error w-10 h-10' />}
      title={t('Common.error')}
      description={description}
    >
      {children}
    </LeanAlert>
  )
}

export { AlertAction }
