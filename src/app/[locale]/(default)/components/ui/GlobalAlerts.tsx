'use client'
import { useTranslations } from 'next-intl'
import { useUserGalleryStore } from '@/js/stores/useUserGalleryStore'
import { LeanAlert } from '@/components/ui/micro/AlertDialogue'

export const BlockingAlertUploadingInProgress: React.FC = () => {
  const t = useTranslations()
  const uploading = useUserGalleryStore(store => store.uploading)
  return uploading
    ? (
      <LeanAlert
        title={t('Common.uploading')}
        description={<progress className='progress w-56' />}
      >
        <div />
      </LeanAlert>)
    : null
}
