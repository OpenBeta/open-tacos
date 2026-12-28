import { useDisciplineLabel } from '@/i18n/discipline'
import { getPathname } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { getScoreForSort, GradeScales } from '@openbeta/sandbag'
import React, { useEffect, useMemo, useState, type JSX } from 'react'
import { useSession } from 'next-auth/react'
import { Climb } from '../../js/types'
import ButtonGroup from '../../components/ui/ButtonGroup'
import { Button } from '../../components/ui/Button'
import { summarize } from '../ui/Description'
import { decodeHtmlEntities, getDisciplineList } from '@/js/utils'
// import { APIFavouriteCollections } from '../../pages/api/user/fav'

interface CragTableProps {
  climbs: Climb[]
  title?: string
}

type CragSortType = 'leftToRight' | 'grade'

function sortRoutes (routes: Climb[], sortType: CragSortType): Climb[] {
  switch (sortType) {
    case 'leftToRight': {
      return routes.sort(
        (a, b) =>
          parseInt(a.metadata.left_right_index, 10) -
          parseInt(b.metadata.left_right_index, 10)
      )
    }
    case 'grade': {
      return routes.sort(
        (a, b) =>
          getScoreForSort(a.yds, GradeScales.YDS) -
          getScoreForSort(b.yds, GradeScales.YDS)
      )
    }
    default:
      return routes
  }
}

function ClimbItem (props: { favs: string[], climb: Climb, hideSummary: boolean }): JSX.Element {
  const displayName = useDisciplineLabel()
  const locale = useLocale()
  const href = getPathname({ locale, href: `/climb/${props.climb.metadata.climbId}` })
  const t = useTranslations()
  const {
    climb: { name, yds, type, fa },
    hideSummary
  } = props
  const [summary] = useMemo(
    () => summarize(props.climb.content.description, 50),
    [props.climb]
  )

  return (
    <div
      className='text-black font-normal hover:bg-purple-100 cursor-pointer
        hover:ring-1 ring-purple-400 rounded-xl transition-colors duration-200
        text-sm sm:text-base hover:shadow-purple-500 hover:shadow w-full
        p-3 border-slate-700 border px-4 md:px-8 flex flex-col'
      data-href={href}
      onClick={() => { window.location.href = href }}
      title={t('Editor.firstAscent', { name: fa })}
    >

      {props.favs.includes(props.climb.metadata.climbId) && (
        <div className='text-xs w-7 h-7 absolute -mt-5 -ml-10 rounded-full bg-white border border-rose-500
        flex items-center justify-center shadow-rose-300 shadow'
        >
          <div className='pt-1'>
            ❤️
          </div>
        </div>
      )}

      <div className='flex items-center mt-2'>
        <div className='text-lg flex-1'> {decodeHtmlEntities(name)}</div>
        <div className='whitespace-nowrap'>{t('Editor.grade')} {yds}</div>
      </div>

      {!hideSummary && (
        <div className='w-full text-sm text-gray-600 mt-2 grow'>{summary}</div>
      )}

      <div className='text-sm mt-2'>
        {t('Editor.disciplinesLabel')} {getDisciplineList(type).map(displayName).join(', ')}
      </div>
    </div>
  )
}

const climbSortByOptions: CragSortType[] = ['leftToRight', 'grade']

export default function CragTable (props: CragTableProps): JSX.Element {
  const t = useTranslations()
  // Index for one of climbSortByOptions
  const [selectedClimbSort, setSelectedClimbSort] = useState<number>(0)
  const [isEditing, setIsEditing] = useState(false)
  const [sortedRoutes, setSortedRoutes] = useState<Climb[]>([])
  const [favs] = useState<string[]>([])
  const { status } = useSession()

  // useEffect(() => {
  //   fetch('/api/user/fav')
  //     .then(async (res) => await res.json())
  //     .then((collections: APIFavouriteCollections) => {
  //       const f = collections.climbCollections.favourites
  //       if (f !== undefined) {
  //         setFavs(f)
  //       }
  //     })
  //     .catch(console.error)
  // }, [])

  useEffect(() => {
    setSortedRoutes(
      sortRoutes([...props.climbs], climbSortByOptions[selectedClimbSort])
    )
  }, [props.climbs, selectedClimbSort])

  const canChangeOrder =
    false && status === 'authenticated' && selectedClimbSort === 0

  return (
    <>
      <div>
        <div className='flex mb-4'>
          {props.title !== undefined
            ? (
              <h2 className='text-2xl font-normal'>{props.title}</h2>
              )
            : (
                ''
              )}

          <div className='flex-1'>
            <ButtonGroup
              disabled={false}
              selected={[selectedClimbSort]}
              onClick={(_: never, index: number) => {
                setSelectedClimbSort(index)
              }}
              className='text-right'
            >
              {climbSortByOptions.map((option, index) => {
                return (
                  <Button
                    key={index}
                    label={option === 'grade' ? t('Common.grade') : t('Area.leftToRight')}
                    className={null}
                    onClick={null}
                  />
                )
              })}
            </ButtonGroup>
          </div>
        </div>
        {canChangeOrder && (
          <div className='flex gap-2 m-1'>
            <Button
              label={isEditing ? t('Editor.save') : t('Editor.editOrder')}
              className=''
              onClick={() => {
                if (isEditing) {
                  console.log('New order: ', sortedRoutes)
                }
                setIsEditing(!isEditing)
              }}
            />
            {isEditing && (
              <Button
                label={t('Common.cancel')}
                className=''
                onClick={() => {
                  setSortedRoutes(
                    sortRoutes([...props.climbs], climbSortByOptions[0])
                  )
                  setIsEditing(false)
                }}
              />
            )}
          </div>
        )}
      </div>
      <div className='grid grid-cols-1 lg:gap-3 xl:grid-cols-4 lg:grid-cols-3 md:grid-cols-2 fr-2'>
        {sortedRoutes.map((i, idx) => (
          <div className='m-1 bg-white' key={i.id}>
            <ClimbItem favs={favs} hideSummary={isEditing} key={i.id} climb={i} />
          </div>
        ))}
      </div>
    </>
  )
}
