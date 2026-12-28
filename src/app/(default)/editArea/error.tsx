'use client'

import { useEffect, type JSX } from 'react'

interface EditAreaErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Error boundary for edit area routes. Transient API failures surface here
 * with a retry action instead of being mistaken for a missing area (404).
 */
export default function EditAreaError ({ error, reset }: EditAreaErrorProps): JSX.Element {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className='flex flex-col items-center justify-center gap-4 p-12 text-center'>
      <h1 className='text-2xl font-semibold'>Unable to load the editor</h1>
      <p className='max-w-md text-secondary'>
        The server took too long or returned an error. Please try again.
      </p>
      <button type='button' className='btn btn-primary' onClick={() => reset()}>
        Try again
      </button>
    </div>
  )
}
