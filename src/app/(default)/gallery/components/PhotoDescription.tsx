'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import usePermissions from '@/js/hooks/auth/usePermissions'
import useMediaCmd from '@/js/hooks/useMediaCmd'
import { UserRole } from '@/js/types/User'

import type { JSX } from 'react'
import type { MediaWithTags } from '@/js/types'

interface PhotoDescriptionProps {
  photo: MediaWithTags
}

/**
 * Displays the uploader's description of a photo. The photo owner (or a user
 * admin) can add, edit or clear it.
 */
export default function PhotoDescription ({ photo }: PhotoDescriptionProps): JSX.Element | null {
  const initialDescription = photo.description ?? ''
  const [description, setDescription] = useState(initialDescription)
  const [draft, setDraft] = useState(initialDescription)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const session = useSession()
  const { updateMediaObjectCmd } = useMediaCmd()
  const { isAuthorized } = usePermissions({ currentUserUuid: photo.user?.userUuid })
  const isAdmin = session.data?.user.metadata.roles?.includes(UserRole.USER_ADMIN) ?? false
  const canEdit = isAuthorized || isAdmin
  const hasDescription = description.trim() !== ''

  // Nothing to show and the viewer can't add one.
  if (!hasDescription && !canEdit) return null

  const startEditing = (): void => {
    setDraft(description)
    setIsEditing(true)
  }

  const cancelEditing = (): void => {
    setDraft(description)
    setIsEditing(false)
  }

  const save = async (): Promise<void> => {
    const nextDescription = draft.trim()
    if (nextDescription === description.trim()) {
      setIsEditing(false)
      return
    }
    setSaving(true)
    const updated = await updateMediaObjectCmd({
      mediaId: photo.id,
      description: nextDescription === '' ? null : nextDescription
    }, session.data?.accessToken)
    setSaving(false)
    if (updated != null) {
      const savedDescription = updated.description ?? ''
      setDescription(savedDescription)
      setDraft(savedDescription)
      setIsEditing(false)
    }
  }

  return (
    <div className='border-b border-base-300 pb-3'>
      <div className='flex items-center justify-between mb-2'>
        <h3 className='text-xs font-semibold text-base-content'>Description</h3>
        {canEdit && !isEditing && (
          <button
            type='button'
            onClick={startEditing}
            className='text-xs text-ob-primary hover:underline'
          >
            {hasDescription ? 'Edit' : 'Add description'}
          </button>
        )}
      </div>

      {isEditing
        ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save()
            }}
          >
            <label htmlFor='photo-description' className='sr-only'>Photo description</label>
            <textarea
              id='photo-description'
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={4}
              disabled={saving}
              placeholder='Describe what this photo shows'
              className='textarea textarea-bordered textarea-sm w-full text-sm'
            />
            <div className='flex justify-end gap-2 mt-2'>
              <button
                type='button'
                onClick={cancelEditing}
                disabled={saving}
                className='btn btn-xs btn-ghost'
              >
                Cancel
              </button>
              <button
                type='submit'
                disabled={saving}
                className='btn btn-xs btn-primary'
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
          )
        : hasDescription && (
          <p className='text-sm text-base-content/80 whitespace-pre-line break-words'>
            {description}
          </p>
        )}
    </div>
  )
}
