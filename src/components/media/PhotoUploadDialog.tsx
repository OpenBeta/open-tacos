'use client'

import { useEffect } from 'react'

import type { JSX } from 'react'

interface PhotoUploadDialogProps {
  files: File[]
  description: string
  onDescriptionChange: (description: string) => void
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

const MAX_VISIBLE_FILES = 5

/**
 * Confirmation dialog shown after selecting photos, with an optional description.
 * The description (when not empty) is stored on every photo being uploaded.
 */
export default function PhotoUploadDialog ({
  files,
  description,
  onDescriptionChange,
  onConfirm,
  onCancel
}: PhotoUploadDialogProps): JSX.Element | null {
  const isOpen = files.length > 0

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => { window.removeEventListener('keydown', onKeyDown) }
  }, [isOpen, onCancel])

  if (!isOpen) return null

  const visibleFiles = files.slice(0, MAX_VISIBLE_FILES)
  const hiddenFileCount = files.length - visibleFiles.length
  const title = files.length === 1 ? 'Upload photo' : `Upload ${files.length} photos`

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
      role='presentation'
      onClick={onCancel}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='photo-upload-dialog-title'
        className='bg-base-100 rounded-box shadow-xl w-full max-w-md p-5'
        onClick={(event) => { event.stopPropagation() }}
      >
        <h2 id='photo-upload-dialog-title' className='text-lg font-semibold'>{title}</h2>

        <ul className='mt-2 text-xs text-base-content/70 space-y-0.5'>
          {visibleFiles.map((file, index) => (
            <li key={`${file.name}-${index}`} className='truncate'>{file.name}</li>
          ))}
          {hiddenFileCount > 0 && (
            <li>+{hiddenFileCount} more {hiddenFileCount === 1 ? 'photo' : 'photos'}</li>
          )}
        </ul>

        <label htmlFor='photo-upload-description' className='block text-sm font-medium mt-4 mb-1'>
          Description (optional)
        </label>
        <textarea
          id='photo-upload-description'
          value={description}
          onChange={(event) => { onDescriptionChange(event.target.value) }}
          rows={4}
          placeholder='Describe what the photo shows'
          className='textarea textarea-bordered textarea-sm w-full text-sm'
        />
        {files.length > 1 && (
          <p className='text-xs text-base-content/60 mt-1'>
            This description will be added to all {files.length} photos.
          </p>
        )}

        <div className='flex justify-end gap-2 mt-4'>
          <button
            type='button'
            onClick={onCancel}
            className='btn btn-sm btn-ghost'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={() => { void onConfirm() }}
            className='btn btn-sm btn-primary'
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  )
}
