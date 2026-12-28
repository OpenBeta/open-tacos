import { useTranslations } from 'next-intl'
import React, { ReactElement, type JSX } from 'react'
import { LightBulbIcon } from '@heroicons/react/24/outline'
import ContentLoader from 'react-content-loader'
import Image from 'next/image'

import { MediaWithTags } from '../../../js/types'
import TagList from '../TagList'
import NextPreviousControl from './NextPreviousControl'
import ResponsiveImage from './ResponsiveImage'
import AddTagCta from './AddTagCta'
import { WithPermission } from '../../../js/types/User'
import DesktopModal from './DesktopModal'

interface SlideViewerProps {
  isOpen: boolean
  initialIndex: number
  onClose?: () => void
  imageList: MediaWithTags[]
  userinfo: JSX.Element
  auth: WithPermission
  onNavigate: (newIndex: number) => void
}

/**
 * Full screen photo viewer with optional previous and next control.
 */
export default function SlideViewer ({
  isOpen,
  onClose,
  initialIndex,
  imageList,
  userinfo,
  auth,
  onNavigate
}: SlideViewerProps): JSX.Element {
  const currentImage = imageList[initialIndex]

  return (
    <DesktopModal
      isOpen={isOpen}
      onClose={onClose}
      mediaContainer={initialIndex >= 0
        ? <ResponsiveImage
            mediaUrl={imageList[initialIndex].mediaUrl}
            isHero
            sizes='60vw'
          />
        : null}
      rhsContainer={
        <RhsContainer
          loaded
          userinfo={userinfo}
          content={
            <InfoContainer
              currentImage={currentImage}
              auth={auth}
              onClose={onClose}
            />
          }
          footer={<><AddTagCta tagCount={currentImage.entityTags.length} auth={auth} /></>}
        />
      }
      controlContainer={
        <NextPreviousControl
          currentImageIndex={initialIndex}
          onChange={onNavigate}
          max={imageList.length - 1}
        />
      }
    />
  )
}

interface SingleViewerProps {
  loaded: boolean
  media: MediaWithTags | null
  userinfo: JSX.Element
  auth: WithPermission
  keyboardTip?: boolean
  onClose?: () => void
}

export const SingleViewer = ({ loaded, media, userinfo, auth, keyboardTip = true, onClose }: SingleViewerProps): JSX.Element => {
  const t = useTranslations()
  return (
    <>
      <div className='block relative overflow-hidden min-w-[350px] min-h-[300px]'>
        {loaded && media?.mediaUrl != null
          ? (<Image
              src={media.mediaUrl}
              alt={t('Gallery.image')}
              width={1200}
              height={700}
              sizes='100vw'
              className='bg-gray-100 w-auto h-[100%] max-h-[700px]'
             />)
          : (<ImagePlaceholder uniqueKey='123' />)}
      </div>
      <RhsContainer
        loaded={loaded}
        userinfo={userinfo}
        content={
          <InfoContainer
            currentImage={media}
            auth={auth}
            keyboardTip={keyboardTip}
            onClose={onClose}
          />
        }
      />
    </>
  )
}

const ImagePlaceholder: React.FC<{ uniqueKey?: string }> = ({ uniqueKey }) => (
  <ContentLoader
    uniqueKey={uniqueKey}
    height={500}
    speed={0}
    backgroundColor='rgb(243 244 246)'
    viewBox='0 0 40 30'
  >
    <rect rx={0} ry={0} width='40' height='30' />
  </ContentLoader>)

const CardContentPlaceholder: React.FC<{ uniqueKey?: string }> = (props) => (
  <ContentLoader
    uniqueKey={props.uniqueKey}
    height={500}
    speed={0}
    backgroundColor='rgb(243 244 246)'
    viewBox='0 0 300 400'
    {...props}
  >
    <circle cx='30' cy='30' r='15' />
    <rect x='58' y='24' rx='2' ry='2' width='140' height='10' />
    <rect x='15' y='80' rx='10' ry='10' width='80' height='16' />
    <rect x='105' y='80' rx='10' ry='10' width='80' height='16' />
  </ContentLoader>
)
interface RhsContainerProps {
  loaded: boolean
  userinfo: ReactElement<any>
  content: ReactElement<any>
  footer?: null | ReactElement<any>
}

const RhsContainer = ({ loaded, userinfo, content, footer = null }: RhsContainerProps): JSX.Element => {
  return loaded
    ? (
      <div className='flex flex-col justify-start h-[inherit] lg:max-w-[400px] min-w-[350px] bg-white'>
        <div className='grow flex-col flex'>
          <div className='border-b px-4 py-4'>
            {userinfo}
          </div>
          <div className='px-4 grow flex flex-col'>
            {content}
          </div>
        </div>
        <div className='border-t'>
          {footer}
        </div>
      </div>
      )
    : (<CardContentPlaceholder uniqueKey='1' />)
}

interface InfoContainerProps {
  currentImage: MediaWithTags | null
  auth: WithPermission
  keyboardTip?: boolean
  onClose?: () => void
}

const InfoContainer = ({ currentImage, auth, keyboardTip = true, onClose }: InfoContainerProps): ReactElement<any> | null => {
  const t = useTranslations()
  if (currentImage == null) return null

  const { entityTags } = currentImage
  const tagCount = entityTags.length
  return (
    <>
      <div className='my-8'>
        <div className='text-primary text-sm'>
          {t('Gallery.tagsLabel')} {tagCount === 0 && <span className='text-tertiary'>{t('Gallery.none')}</span>}
        </div>
        {tagCount > 0 &&
          <TagList
            mediaWithTags={currentImage}
            {...auth}
            showDelete
            className='my-2'
          />}
      </div>

      {tagCount === 0 &&
        <div className='my-8 text-secondary flex items-center space-x-1'>
          <LightBulbIcon className='w-6 h-6 stroke-1 stroke-ob-primary' />
          <span className='mt-1 text-xs'>{t('Gallery.help')}</span>
        </div>}

      <div className='flex-1' />
      {keyboardTip &&
        <div className='mb-2 flex flex-col gap-4 text-sm text-base-300 font-semibold'>
          <div> {t('Gallery.shortcuts')}</div>
          <div className='flex flex-col gap-2'>
            <span><kbd className='mr-2 kbd'>◀︎</kbd>{t('Gallery.back')}</span>
            <span><kbd className='mr-2 kbd'>▶︎</kbd>{t('Gallery.ahead')}</span>
          </div>
        </div>}
      {auth.isAuthorized &&
        <div className='my-8 flex items-center hover:bg-rose-50 p-2 rounded-lg transition'>
          <div className='text-primary text-sm flex-1'>{t.rich('Gallery.enable', { strong: chunks => <strong>{chunks}</strong> })}</div>
        </div>}
    </>
  )
}
