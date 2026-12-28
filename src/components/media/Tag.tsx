import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { XCircleIcon } from '@heroicons/react/20/solid'
import NetworkSquareIcon from '../../assets/icons/network-square-icon.svg'

import clx from 'classnames'
import { EntityTag, TagTargetType } from '../../js/types'
import { OnDeleteCallback } from './TagList'
import { MouseEventHandler, type JSX } from 'react'
import { decodeHtmlEntities, getAreaPageFriendlyUrl, getClimbPageFriendlyUrl } from '@/js/utils'

interface PhotoTagProps {
  mediaId: string
  tag: EntityTag
  onDelete: OnDeleteCallback
  isAuthorized?: boolean
  showDelete?: boolean
  size?: 'md' | 'lg'
}

export default function Tag ({ mediaId, tag, onDelete, size = 'md', showDelete = false, isAuthorized = false }: PhotoTagProps): JSX.Element | null {
  const t = useTranslations()
  const [url, name] = resolver(tag)
  if (url == null || name == null) return null
  const displayName = decodeHtmlEntities(name)
  const isArea = tag.type === TagTargetType.area

  return (
    (
      <Link
        href={url}
        prefetch={false}
        className={
        clx('badge hover:underline max-w-full',
          isArea ? 'badge-info bg-opacity-60' : 'badge-outline',
          size === 'lg' ? 'badge-lg gap-2' : 'gap-1')
      }
        onClick={stopPropagation}
        title={displayName}
      >

        {isArea && <div className='h-6 w-6 grid place-content-center'><NetworkSquareIcon className='w-6 h-6' /></div>}
        <div className='mt-0.5 whitespace-nowrap truncate text-sm'>{displayName}</div>
        {isAuthorized && showDelete &&
          <button
            onClick={(e) => {
              e.preventDefault()
              void onDelete({ mediaId, tagId: tag.id, entityId: tag.targetId, entityType: tag.type, ancestorList: tag.ancestors.split(',') })
            }}
            title={t('Gallery.deleteTag')}
          >
            <div className='rounded-full -mr-2.5'>
              <XCircleIcon className={clx('cursor-pointer stroke-1 hover:stroke-2', size === 'lg' ? 'w-6 h-6' : 'w-5 h-5')} />
            </div>
          </button>}

      </Link>
    )
  )
}

const stopPropagation: MouseEventHandler = (event) => event.stopPropagation()

/**
 * Extract entity url and name from a tag
 * @param tag
 * @returns [url, name]
 */
export const resolver = (props: EntityTag): [string, string] | [null, null] => {
  if (props == null) return [null, null]
  const { targetId: id, climbName, areaName, type } = props
  switch (type) {
    case TagTargetType.climb: {
      return [getClimbPageFriendlyUrl(id, climbName ?? ''), climbName ?? '']
    }
    case TagTargetType.area: {
      return [getAreaPageFriendlyUrl(id, areaName), areaName]
    }
    default: return [null, null]
  }
}
