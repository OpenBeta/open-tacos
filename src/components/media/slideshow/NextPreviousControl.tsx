import { useTranslations } from 'next-intl'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { useHotkeys } from 'react-hotkeys-hook'

import { Button, ButtonVariant } from '../../ui/BaseButton'

import type { JSX } from 'react'

interface NavBarProps {
  currentImageIndex: number
  onChange: (newIndex: number) => void
  max: number
}

export default function NextPreviousControl ({ currentImageIndex, onChange, max }: NavBarProps): JSX.Element {
  const t = useTranslations()
  useHotkeys('left', () => {
    if (currentImageIndex > 0) {
      void onChange(currentImageIndex - 1)
    }
  }, [currentImageIndex])
  useHotkeys('right', () => {
    if (currentImageIndex < max) {
      void onChange(currentImageIndex + 1)
    }
  }, [currentImageIndex])
  return (
    <div className='absolute w-full flex items-center justify-between px-2'>
      {currentImageIndex > 0
        ? <Button
            ariaLabel={t('Gallery.previousControl')}
            label={<ChevronLeftIcon className='w-8 h-8' />}
            variant={ButtonVariant.ROUNDED_ICON_SOLID}
            onClick={() => onChange(currentImageIndex - 1)}
          />
        : <div />}
      {currentImageIndex < max
        ? <Button
            ariaLabel={t('Gallery.nextControl')}
            label={<ChevronRightIcon className='w-8 h-8 ' />}
            variant={ButtonVariant.ROUNDED_ICON_SOLID}
            onClick={() => onChange(currentImageIndex + 1)}
          />
        : <div />}
    </div>
  )
}
