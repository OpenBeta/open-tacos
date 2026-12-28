import { useTranslations } from 'next-intl'
import { Camera } from '@phosphor-icons/react/dist/ssr'
import { BaseUploaderWithNext13Context } from './BaseUploader'

export const UploadPhotoButton: React.FC = () => {
  const t = useTranslations()
  return (
    <BaseUploaderWithNext13Context className='btn no-animation'>
      <Camera size={20} /> <span className='hidden md:inline'>{t('Common.photo')}</span>
    </BaseUploaderWithNext13Context>
  )
}

export const UploadPhotoTextOnlyButton: React.FC = () => {
  const t = useTranslations()
  return (
    <BaseUploaderWithNext13Context className='btn btn-outline btn-primary no-animation'>
      <span>{t('Gallery.addPhoto')}</span>
    </BaseUploaderWithNext13Context>
  )
}
