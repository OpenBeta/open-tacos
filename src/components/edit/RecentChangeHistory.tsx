import { useDateLocale } from '@/i18n/useDateLocale'
import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import React, { type JSX } from 'react'
import { Link } from '@/i18n/navigation'
import { X, PencilSimple, FilePlus, ArrowsDownUp } from '@phosphor-icons/react/dist/ssr'
import { PlusIcon, MinusIcon, PencilIcon } from '@heroicons/react/24/outline'
import { formatDistanceToNowStrict } from 'date-fns'
import clx from 'classnames'

import { ChangesetType, ChangeType, AreaType, ClimbType, OrganizationType, DocumentTypeName } from '../../js/types'
import { decodeHtmlEntities, getAreaPageFriendlyUrl, getClimbPageFriendlyUrl } from '@/js/utils'

export interface RecentChangeHistoryProps {
  history: ChangesetType[]
}

/**
 * Show all changes
 */
export default function RecentChangeHistory ({ history }: RecentChangeHistoryProps): JSX.Element {
  return (
    <div className='mt-4 flex flex-col gap-y-10 w-full'>
      {history.map(changetset => <ChangesetCard key={changetset.id} changeset={changetset} />)}
    </div>
  )
}

interface ChangesetRowProps {
  changeset: ChangesetType
}

/**
 * A card showing individual changeset
 */
export const ChangesetCard: React.FC<ChangesetRowProps> = ({ changeset }) => {
  const t = useTranslations()
  const { createdAt, editedByUser, operation, changes } = changeset

  const operationLabelMap = operationLabels(t)
  const op = operationLabelMap?.[operation] ?? operationLabelMap.unknown
  return (
    <div className='block w-full max-w-md'>
      <Header userId={editedByUser} opStr={op.badge} createdAt={createdAt} />
      <div className={clx('border-l-8 card card-compact w-full bg-base-100 border shadow-lg', op.borderCue)}>
        <div className='card-body'>
          <div className='px-2'>
            {changes.map(change => (
              <React.Fragment key={change.changeId}>
                <AreaChange {...change} />
                <ClimbChange {...change} />
                <OrganizationChange {...change} />
              </React.Fragment>))}
          </div>
        </div>
      </div>
    </div>

  )
}

const UserAvatar: React.FC<{ userId?: string }> = ({ userId }) => {
  return (
    <div className='avatar placeholder'>
      <div className='bg-neutral-focus text-neutral-content h-6 rounded-full'>
        {userId?.[0]?.toUpperCase() ?? 'U'}
      </div>
    </div>
  )
}
const Header: React.FC<{ userId?: string, opStr: string, createdAt: number }> = ({ userId, opStr, createdAt }) => {
  const locale = useDateLocale()
  const t = useTranslations()
  return (
    <div className='mb-2 flex items-center justify-between flex-wrap gap-y-1.5'>
      <div className='flex items-center gap-1'>
        {userId == null
          ? (
            <div className='flex items-center gap-2'>
              <UserAvatar userId={userId} />
              <span className='text-sm text-secondary'>{t('Common.unknown')}</span>
            </div>)
          : (
            <Link className='flex items-center gap-2' href={`/u/${userId}`}>
              <UserAvatar userId={userId} />
              <span className='text-sm text-secondary'>{userId}</span>
            </Link>)}
        <div className='pl-0.5 text-sm'>{opStr}</div>
      </div>

      <div className='text-sm text-base-content/70 italic mr-2'>
        {formatDistanceToNowStrict(createdAt, { locale, addSuffix: false })}
      </div>
    </div>
  )
}

const ClimbChange = ({ fullDocument, updateDescription, dbOp }: ChangeType): JSX.Element | null => {
  const t = useTranslations()
  if (fullDocument.__typename !== DocumentTypeName.Climb) {
    return null
  }

  const climbName = decodeHtmlEntities((fullDocument as ClimbType).name)
  const climbPageUrl = getClimbPageFriendlyUrl((fullDocument as ClimbType).id, climbName)
  // @ts-expect-error
  const icon = dbOpIcon[dbOp]
  return (
    <div className='ml-2 flex gap-x-2'>
      <div className='flex gap-2'><span>{icon}</span><span className='badge badge-sm badge-info'>{t('Common.climb')}</span></div>

      <div className=''>
        <div className=''>
          {dbOp === 'delete'
            ? <span>{climbName}</span>
            : (
              <Link
                href={climbPageUrl}
                className='link link-hover'
              >
                {climbName}
              </Link>)}
        </div>
        <div className='text-xs text-base-300'>
          <UpdatedFields fields={updateDescription?.updatedFields} doc={fullDocument as ClimbType} />
        </div>
      </div>
    </div>
  )
}

const AreaChange = ({ fullDocument, updateDescription, dbOp }: ChangeType): JSX.Element | null => {
  const t = useTranslations()
  if (fullDocument.__typename !== DocumentTypeName.Area) {
    return null
  }
  const { uuid, areaName } = fullDocument as AreaType
  const displayAreaName = decodeHtmlEntities(areaName)
  const url = getAreaPageFriendlyUrl(uuid, areaName)
  // @ts-expect-error
  const icon = dbOpIcon[dbOp]
  return (
    <div className='ml-2 flex gap-x-2'>
      <div className='flex gap-2'>{icon} <span className='badge badge-sm badge-warning'>{t('Common.area')}</span></div>

      <div className=''>
        <div className=''>
          {dbOp === 'delete'
            ? <span>{displayAreaName}</span>
            : (<Link href={url} className='link link-hover'>{displayAreaName}</Link>)}
        </div>
        <div className='text-xs text-base-300'>
          <UpdatedFields fields={updateDescription?.updatedFields} doc={fullDocument as AreaType} />
        </div>
      </div>
    </div>
  )
}

const OrganizationChange = ({ fullDocument, updateDescription, dbOp }: ChangeType): JSX.Element | null => {
  const t = useTranslations()
  if (fullDocument.__typename !== DocumentTypeName.Organization) {
    return null
  }
  // @ts-expect-error
  const icon = dbOpIcon[dbOp]
  return (
    <div className='py-2 ml-2 flex gap-x-2'>
      <div className='flex gap-2'>{icon} <span className='badge badge-sm badge-warning'>{t('Editor.organization')}</span></div>

      <div className=''>
        <div className=''>
          <span>{(fullDocument as OrganizationType).displayName}</span>
        </div>
        <div className='text-xs text-base-300'>
          <UpdatedFields fields={updateDescription?.updatedFields} doc={fullDocument as OrganizationType} />
        </div>
      </div>
    </div>
  )
}

interface UpdatedFieldsProps {
  fields: string[] | undefined
  doc: any
}

const excludedPatterns = [
  /^_change/,
  /^updatedAt/,
  /^updatedBy/,
  /^_deleting/,
  /children/,
  /byGrade/,
  /byDiscipline/,
  /sub_type/,
  /buffer/,
  /position/,
  /bbox/,
  /polygon/
]

const shouldHideField = (field: string): boolean => {
  return excludedPatterns.some(pattern => pattern.test(field))
}

const UpdatedFields = ({ fields, doc }: UpdatedFieldsProps): JSX.Element | null => {
  if (fields == null) return null
  return (
    <div>
      {fields.map(field => {
        if (shouldHideField(field)) return null

        if (field in doc) {
          const value = JSON.stringify(doc[field])
          return (<div key={field}>{field} -&gt; {value}{field.includes('length') ? 'm' : ''}</div>)
        }

        if (field.includes('.')) {
          let [parent, child] = field.split('.')
          if (parent === 'content' && doc.__typename === DocumentTypeName.Area) {
            parent = 'areaContent'
          }
          if (parent in doc && child in doc[parent]) {
            const value = JSON.stringify(doc[parent][child])
            return (<div key={field}>{child} -&gt; {value}</div>)
          }
          return (<div key={field}>{child}</div>)
        }

        return null
      })}
    </div>
  )
}

interface ActionIconProps {
  icon: JSX.Element
  clz?: 'bg-primary' | 'bg-info' | 'bg-warning' | 'bg-success' | 'bg-error'
}
const ActionIcon = ({ icon, clz }: ActionIconProps): JSX.Element => (
  <div className={`bg-opacity-60 rounded-full border border-base-300 p-2 ${clz ?? ''}`}>{icon}</div>
)

const operationLabels = (t: Translator): Record<string, { badge: string, borderCue?: string, icon?: JSX.Element }> => ({
  addArea: {
    borderCue: 'border-l-green-500',
    badge: t('Editor.areaAdded'),
    icon: <ActionIcon icon={<PlusIcon className='w-6 h-6 stroke-base-300 stroke-2' />} clz='bg-success' />
  },
  updateArea: {
    borderCue: 'border-l-neutral',
    badge: t('Editor.areaEdited'),
    icon: <ActionIcon icon={<PencilIcon className='w-6 h-6 stroke-base-300' />} />
  },
  addCountry: {
    borderCue: 'border-l-green-500',
    badge: t('Editor.countryAdded'),
    icon: <ActionIcon icon={<PlusIcon className='w-6 h-6 stroke-base-300' />} />
  },
  deleteArea: {
    borderCue: 'border-l-pink-500',
    badge: t('Editor.areaDeleted'),
    icon: <ActionIcon icon={<MinusIcon className='w-6 h-6 stroke-base-300' />} clz='bg-error' />
  },
  updateDestination: {
    borderCue: 'border-l-neutral',
    badge: t('Editor.destination'),
    icon: <ActionIcon icon={<PencilIcon className='w-6 h-6 stroke-base-300' />} />
  },

  addClimb: {
    borderCue: 'border-l-green-500',
    badge: t('Editor.climbAdded'),
    icon: <ActionIcon icon={<PlusIcon className='w-6 h-6 stroke-base-300 stroke-2' />} clz='bg-success' />
  },
  deleteClimb: {
    borderCue: 'border-l-pink-500',
    badge: t('Editor.climbDeleted'),
    icon: <ActionIcon icon={<PencilIcon className='w-6 h-6 stroke-base-300' />} clz='bg-error' />
  },
  updateClimb: {
    borderCue: 'border-l-neutral',
    badge: t('Editor.climbUpdated'),
    icon: <ActionIcon icon={<PencilIcon className='w-6 h-6 stroke-base-300' />} />
  },
  addOrganization: {
    badge: t('Editor.organizationAdded'),
    borderCue: 'border-l-green-500',
    icon: <ActionIcon icon={<PlusIcon className='w-6 h-6 stroke-base-300 stroke-2' />} clz='bg-success' />
  },
  updateOrganization: {
    badge: t('Editor.organizationUpdated'),
    borderCue: 'border-l-neutral',
    icon: <ActionIcon icon={<PencilIcon className='w-6 h-6 stroke-base-300' />} />
  },
  deleteOrganization: {
    badge: t('Editor.organizationDeleted'),
    borderCue: 'border-l-pink-500',
    icon: <ActionIcon icon={<MinusIcon className='w-6 h-6 stroke-base-300' />} clz='bg-error' />
  },
  orderArea: {
    badge: t('Editor.reordered')
  },
  unknown: {
    badge: t('Editor.unknown'),
    borderCue: '',
    icon: <ActionIcon icon={<ArrowsDownUp />} />
  }
})

const dbOpIcon = {
  insert: <FilePlus weight='bold' />,
  update: <PencilSimple />,
  delete: <X weight='bold' />
}
