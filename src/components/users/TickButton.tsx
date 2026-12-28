'use client'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import React, { useEffect, useState, type JSX } from 'react'
import { getTicksByUserAndClimb } from '../../js/graphql/api'
import { TickType } from '../../js/types'
import TickForm from './TickForm'
import TicksModal from './TicksModal'

interface Props {
  climbId: string
  areaId?: string
  name?: string
  grade?: string
  climbType: object
}

const IsTicked: React.FC<any> = ({ loading, onClick }) => {
  const t = useTranslations()
  return (
    <button
      type='button'
      disabled={loading}
      onClick={onClick}
      className='btn btn-primary btn-sm'
    >{t('Logbook.viewTicks')}
    </button>
  )
}

export default function TickButton ({ climbId, areaId, name, grade, climbType }: Props): JSX.Element | null {
  const t = useTranslations()
  const [loading, setLoading] = useState(false)
  const [isTicked, setIsTicked] = useState<boolean>(false)
  const [viewTicks, setViewTicks] = useState<boolean>(false)
  const [ticks, setTicks] = useState<TickType[]>([])
  const [open, setOpen] = useState(false)
  const session = useSession()

  useEffect(() => {
    if (session.status === 'authenticated') {
      getTicks()
    }
  }, [session.status])

  function getTicks (): void {
    const userId = session.data?.user.metadata.uuid ?? ''
    if (userId !== '') {
      setLoading(true)
      getTicksByUserAndClimb(climbId, userId)
        .then((data) => {
          if (data.length > 0) {
            setTicks(data)
            setIsTicked(true)
          } else {
            setTicks(data)
          }
        }
        )
        .finally(() => {
          setLoading(false)
        })
    }
  }

  // If there is some kind of programming error / user is un-authenticated we render nothing
  if ((climbId === undefined && areaId === null) || session.status === 'unauthenticated') {
    return null
  }

  return (
    <>
      {!isTicked &&
        <button
          type='button'
          onClick={() => setOpen(true)}
          className='btn btn-primary btn-sm'
        >
          {loading
            ? (
              <span className='animate-pulse'>
                {t('Logbook.working')}
              </span>
              )
            : t('Logbook.tick')}
        </button>}
      {isTicked && <IsTicked loading={loading} onClick={() => setViewTicks(true)} />}
      <TickForm open={open} setTicks={setTicks} ticks={ticks} setOpen={setOpen} isTicked={setIsTicked} climbId={climbId} name={name} grade={grade} climbType={climbType} />
      <TicksModal open={viewTicks} setOpen={setViewTicks} climbName={name} ticks={ticks} setTicks={setTicks} setOpenForm={setOpen} />
    </>
  )
}
