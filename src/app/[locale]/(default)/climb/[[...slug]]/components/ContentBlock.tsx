import { useTranslations } from 'next-intl'
import { Climb } from '@/js/types'
import { WikiMarkdown } from '@/components/ui/WikiMarkdown'

export const ContentBlock: React.FC<Pick<Climb, 'content'>> = ({ content: { description, location, protection } }) => {
  const t = useTranslations()
  return (
    <>
      <div className='mb-3 flex justify-between items-center'>
        <h3>{t('Common.description')}</h3>
      </div>
      <WikiMarkdown>{description}</WikiMarkdown>
      {(location?.trim() !== '') && (
        <>
          <h3 className='mb-3 mt-6'>{t('Common.location')}</h3>
          <WikiMarkdown>{location}</WikiMarkdown>
        </>
      )}

      {(protection?.trim() !== '') && (
        <>
          <h3 className='mb-3 mt-6'>{t('Area.protection')}</h3>
          <WikiMarkdown>{protection}</WikiMarkdown>
        </>
      )}
    </>
  )
}
