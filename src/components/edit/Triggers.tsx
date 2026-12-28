'use client'
import { useTranslations } from 'next-intl'
import { useState, useCallback, type JSX } from 'react'
import { GraphQLError } from 'graphql'
import { Trash } from '@phosphor-icons/react/dist/ssr'
import { PlusIcon, PlusCircleIcon } from '@heroicons/react/20/solid'
import { MobileDialog, DialogContent, DialogTrigger } from '../ui/MobileDialog'
import DeleteAreaAndClimbForm from './DeleteAreaAndClimbForm'
import AddAreaForm, { AddAreaFormProps } from './AddChildAreaForm'
import { toast } from 'react-toastify'
import Tooltip from '../ui/Tooltip'

interface DeleteAreaTriggerProps {
  parentUuid: string
  areaUuid: string
  areaName: string
  returnToParentPageAfterDelete?: boolean
  onSuccess?: () => void
  onError?: (error: GraphQLError) => void
  disabled?: boolean
  children?: JSX.Element
}

/**
 * A high level component that triggers the Delete Area dialog.  You can pass an optional nested component to customize the look and feel of the trigger button.
 *
 * Example:
 * ```
 * <DeleteAreaTrigger>
 *   <DeleteAreaTriggerButtonSm disabled={!canEdit}/>
 * </DeleteAreaTrigger>
 * ```
 * @param areaName j
 */
export const DeleteAreaTrigger = ({ areaName, areaUuid, parentUuid, disabled = false, returnToParentPageAfterDelete, onSuccess, children }: DeleteAreaTriggerProps): JSX.Element => {
  const t = useTranslations()
  const [isOpen, setOpen] = useState(false)
  const onSuccessHandler = useCallback((): void => {
    setOpen(false)
    toast.info(t('Editor.deleted', { name: areaName }))
    if (onSuccess != null) {
      onSuccess()
    }
  }, [])
  return (
    <MobileDialog modal open={isOpen} onOpenChange={setOpen}>
      {children == null
        ? <DeleteAreaTriggerButtonDefault disabled={disabled} />
        : children}
      <DialogContent title={t('Editor.removeArea')}>
        <DeleteAreaAndClimbForm
          name={areaName}
          uuid={areaUuid}
          parentUuid={parentUuid}
          onSuccess={onSuccessHandler}
          returnToParentPageAfterDelete={returnToParentPageAfterDelete}
        />
      </DialogContent>
    </MobileDialog>
  )
}

export interface TriggerButtonProps {
  disabled: boolean
}

const DeleteAreaTriggerButtonDefault = ({ disabled }: TriggerButtonProps): JSX.Element => {
  const t = useTranslations()
  return (
    <DialogTrigger
      className='btn btn-primary btn-sm btn-outline px-6'
      disabled={disabled}
      type='button'
    >
      {t('Common.delete')}
    </DialogTrigger>
  )
}

/**
 * A small delete trigger button
 */
export const DeleteAreaTriggerButtonSm = ({ disabled }: TriggerButtonProps): JSX.Element => {
  const t = useTranslations()
  return (
    disabled
      ? (
        <Tooltip
          content={t('Editor.deleteChildren')} enabled={disabled}
        >
          <div className='btn btn-ghost btn-circle btn-primary btn-disabled btn-sm'>
            <Trash size={18} />
          </div>
        </Tooltip>)
      : (
        <DialogTrigger
          data-no-dnd='true'
          disabled={disabled}
          type='button'
          asChild
        >
          <button className='z-50 btn btn-ghost btn-circle btn-sm'>
            <Trash size={18} />
          </button>
        </DialogTrigger>)

  )
}

export type AddAreaTriggerProps = Omit<AddAreaFormProps, 'onError'> & { children?: JSX.Element }

/**
 * A high level component that triggers the Add Area dialog.  See  {@link DeleteAreaTrigger} for a customization example.
 */
export const AddAreaTrigger = ({ parentName, parentUuid, onSuccess, children }: AddAreaTriggerProps): JSX.Element => {
  const t = useTranslations()
  const [hasChanges, setHasChanges] = useState(false)

  const onOpenChange = (isOpen: boolean): void => {
    if (!isOpen && hasChanges && onSuccess != null) {
      onSuccess()
    }
  }

  return (
    <MobileDialog modal onOpenChange={onOpenChange}>
      {children == null
        ? <AddAreaTriggerButtonCTA />
        : children}
      <DialogContent title={t('Editor.addArea')}>
        <AddAreaForm
          parentName={parentName}
          parentUuid={parentUuid}
          onSuccess={() => setHasChanges(true)}
        />
      </DialogContent>
    </MobileDialog>
  )
}

/**
 * Default trigger button
 */
const AddAreaTriggerButtonCTA = (): JSX.Element => {
  const t = useTranslations()
  return (
    <DialogTrigger className='flex flex-row items-center gap-4'>
      <div className='border-secondary border-dashed border-4 w-24 h-24 hover:bg-secondary hover:bg-opacity-60 rounded-box flex items-center justify-center'>
        <PlusIcon className='w-8 h-8 text-secondary' />
      </div>
      <div>{t('Editor.createArea')}</div>
    </DialogTrigger>
  )
}

export const AddAreaTriggerButtonMd = (): JSX.Element => {
  const t = useTranslations()
  return (
    <DialogTrigger data-no-dnd='true' className='btn btn-sm w-full md:btn-wide btn-solid btn-secondary border-dashed border-2 gap-2'>
      <PlusIcon className='stroke-2 w-5 h-5' data-no-dnd='true' /> {t('Editor.newArea')}
    </DialogTrigger>
  )
}

export const AddAreaTriggerButtonSm = (): JSX.Element => (
  <DialogTrigger className='btn btn-square btn-sm btn-ghost'>
    <PlusCircleIcon className='w-6 h-6 text-base-content/80' />
  </DialogTrigger>
)
