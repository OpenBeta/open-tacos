'use client'
import { useState, type JSX } from 'react'
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog'
import { FolderArrowDownIcon } from '@heroicons/react/24/outline'
import { signIn, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'react-toastify'
import clx from 'classnames'

import { INPUT_DEFAULT_CSS } from '../ui/form/TextArea'
import { LeanAlert } from '../ui/micro/AlertDialogue'

interface Props {
  username: string
}
// regex pattern to validate mountain project input
const pattern = /^https:\/\/www.mountainproject.com\/user\/\d{9}\/[a-zA-Z-]*/

/**
 *
 * @prop username -- the openbeta username of the user
 *
 * @returns JSX element
 */
export function ImportFromMtnProj ({ username }: Props): JSX.Element {
  const [mpUID, setMPUID] = useState('')
  const session = useSession()
  const router = useRouter()
  const [show, setShow] = useState<boolean>(false)
  const [showInput, setShowInput] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [importedCount, setImportedCount] = useState<number | null>(null)

  // this function is for when the component is rendered as a button and sends the user straight to the input form
  function straightToInput (): void {
    if (session.status !== 'authenticated') {
      void signIn('auth0')
    } else {
      setShowInput(true)
      setShow(true)
    }
  }

  async function getTicks (): Promise<void> {
    setErrors([])
    if (pattern.test(mpUID)) {
      setLoading(true)

      try {
        const { count } = await bulkImportProxy(mpUID)

        if (count > 0) {
          setImportedCount(count)
          toast.info(
            <>
              {count} ticks have been imported! 🎉 <br />
              Redirecting in a few seconds...
            </>
          )

          setTimeout(() => {
            router.push(`/u/${username}/ticks`)
            setShow(false)
            setImportedCount(null)
          }, 4000)
        } else {
          setErrors(['Sorry, no ticks were found for that user. Please check your Mountain Project ID and try again.'])
          toast.error('Sorry, no ticks were found for that user. Please check your Mountain Project ID and try again.')
        }
      } catch (error) {
        toast.error('Sorry, something went wrong. Please check your network and try again.')
        setErrors(['Sorry, something went wrong. Please check your network and try again.'])
      } finally {
        setLoading(false)
      }
    } else {
      // handle errors
      setErrors(['Please input a valid Mountain Project ID'])
    }
  }

  return (
    <>
      <button onClick={straightToInput} className='btn btn-xs md:btn-sm btn-primary'>Import ticks</button>

      {show && (
        <LeanAlert
          icon={
            loading
              ? null
              : (
                  importedCount !== null
                    ? (
                      <FolderArrowDownIcon className='h-6 w-6 text-green-500' aria-hidden='true' />
                      )
                    : (
                      <FolderArrowDownIcon className='h-6 w-6 text-gray-400' aria-hidden='true' />
                      )
                )
          }
          title={
            loading
              ? 'Importing ticks...'
              : (importedCount !== null
                  ? 'Import Complete!'
                  : (showInput ? 'Input your Mountain Project profile link' : 'Import your ticks from Mountain Project'))
          }
          description={
            loading || importedCount !== null
              ? null
              : (!showInput ? "Don't lose your progress, bring it over to Open Beta." : null)
          }
          closeOnEsc={!loading}
          stackChildren
        >
          {loading
            ? (
              <div className='flex flex-col items-center justify-center p-4 w-full'>
                <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-ob-secondary' />
                <span className='mt-2 text-sm text-primary font-medium'>Fetching ticks from Mountain Project...</span>
              </div>
              )
            : importedCount !== null
              ? (
                <div className='flex flex-col items-center justify-center p-4 w-full'>
                  <p className='text-lg font-semibold text-green-600 dark:text-green-400'>
                    {importedCount} ticks have been imported! 🎉
                  </p>
                  <p className='mt-2 text-sm text-gray-500'>
                    Redirecting you to your ticks page in a few seconds...
                  </p>
                  <div className='mt-4 flex flex-col space-y-2 w-full'>
                    <Link
                      href={`/u/${username}/ticks`}
                      className='btn btn-primary w-full'
                      onClick={() => {
                        setShow(false)
                        setImportedCount(null)
                      }}
                    >
                      Go to my ticks now
                    </Link>
                    <AlertDialogPrimitive.Cancel
                      asChild onClick={() => {
                        setShow(false)
                        setImportedCount(null)
                        setErrors([])
                      }}
                    >
                      <button className='btn btn-outline w-full'>Close</button>
                    </AlertDialogPrimitive.Cancel>
                  </div>
                </div>
                )
              : (
                <>
                  {(errors != null) && errors.length > 0 && errors.map((err, i) => <p className='mt-2 text-ob-primary' key={i}>{err}</p>)}

                  {showInput && (
                    <div className='mt-1 relative rounded-md shadow-sm'>
                      <input
                        type='text'
                        name='website'
                        id='website'
                        value={mpUID}
                        onChange={(e) => setMPUID(e.target.value)}
                        className={clx(INPUT_DEFAULT_CSS, 'w-full')}
                        placeholder='https://www.mountainproject.com/user/123456789/username'
                        disabled={loading}
                      />
                    </div>
                  )}

                  <div className='mt-3 flex space-x-7 justify-center'>
                    {!showInput && (
                      <button
                        type='button'
                        onClick={() => setShowInput(true)}
                        className='text-center p-2 border-2 rounded-xl border-ob-primary transition
                    text-ob-primary hover:bg-ob-primary hover:ring hover:ring-ob-primary ring-offset-2
                    hover:text-white w-32 font-bold'
                      >
                        Show me how
                      </button>
                    )}

                    {showInput && (
                      <button
                        type='button'
                        onClick={() => { void getTicks() }}
                        className='btn btn-primary'
                      >
                        Get my ticks!
                      </button>
                    )}

                    <AlertDialogPrimitive.Cancel
                      asChild onClick={() => {
                        setShow(false)
                        setErrors([])
                      }}
                    >
                      <button className='btn btn-outline'>Cancel</button>
                    </AlertDialogPrimitive.Cancel>
                  </div>
                </>
                )}
        </LeanAlert>
      )}
    </>
  )
}

export default ImportFromMtnProj

type BulkImportFn = (profileUrl: string) => Promise<{ count: number }>

const bulkImportProxy: BulkImportFn = async (profileUrl: string) => {
  const res = await fetch('/api/user/bulkImportTicks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      profileUrl
    })
  })
  return await res.json()
}
