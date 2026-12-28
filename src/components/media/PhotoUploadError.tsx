import { useTranslations } from 'next-intl'
import { userMediaStore } from '../../js/stores/media'
import { ErrorAlert } from '../edit/alerts/Alerts'
import { AlertAction } from '../ui/micro/AlertDialogue'

import type { JSX } from 'react'

interface PhotoUploadErrorMessageProps {
  photoUploadErrorMessage: string
}

const onClose = (): void => { void userMediaStore.set.setPhotoUploadErrorMessage(null) }

const PhotoUploadError = ({ photoUploadErrorMessage }: PhotoUploadErrorMessageProps): JSX.Element => {
  const t = useTranslations()
  return (
    <ErrorAlert description={photoUploadErrorMessage}>
      <AlertAction
        className='text-center p-2 border-2 rounded-xl border-ob-primary transition
                          text-ob-primary hover:bg-ob-primary hover:ring hover:ring-ob-primary ring-offset-2
                          hover:text-white w-1/6 font-bold'
        onClick={onClose}
      >
        {t('Common.ok')}
      </AlertAction>
    </ErrorAlert>
  )
}

export default PhotoUploadError
