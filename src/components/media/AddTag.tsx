import { useTranslations } from 'next-intl'
import { PlusIcon } from '@heroicons/react/24/outline'

import ClimbSearchForTagging from '../search/ClimbSearchForTagging'
import { EntityType, MediaWithTags, TagTargetType, TypesenseAreaType, TypesenseDocumentType } from '../../js/types'
import { AddEntityTagProps } from '../../js/graphql/gql/tags'

import type { JSX } from 'react'

interface ImageTaggerProps {
  mediaWithTags: MediaWithTags
  label?: JSX.Element
  openSearch?: boolean
  onCancel?: () => void
  onAdd: (props: AddEntityTagProps) => Promise<void>
}

/**
 * Allow users to tag an image, ie associate a climb with an image.  Tag data will be recorded in the backend.
 * @param label A button that opens the climb search
 * @param imageInfo image info object
 */
export default function AddTag ({ mediaWithTags, onCancel, onAdd, label, openSearch = false }: ImageTaggerProps): JSX.Element | null {
  return (
    <ClimbSearchForTagging
      onCancel={onCancel}
      label={label}
      openSearch={openSearch}
      onSelect={(props) => {
        const linkedEntityId = props.type === EntityType.climb
          ? (props as TypesenseDocumentType).climbUUID
          : (props as TypesenseAreaType).id
        void onAdd({
          mediaId: mediaWithTags.id,
          entityId: linkedEntityId,
          entityType: props.type === EntityType.climb ? TagTargetType.climb : TagTargetType.area
        })
      }}
    />
  )
}

export const DesktopLabel = (): JSX.Element => {
  const t = useTranslations()
  return (
    <button className='badge gap-2 text-sm' aria-label={t('Gallery.search')}>
      <PlusIcon className='w-6 h-6' /> {t('Gallery.addTag')}
    </button>
  )
}
