'use client'
import { useTranslations } from 'next-intl'
import { useState, useMemo } from 'react'
import { Link } from '@/i18n/navigation'
import dynamic from 'next/dynamic'
import { TickType } from '@/js/types'
import { useTickLabel, useTickDate } from '@/i18n/tick'
import { isValidTickDate, sortTicksByDateDesc } from '@/js/tickDate'
import { decodeHtmlEntities } from '@/js/utils'
import ImportFromMtnProj from '@/components/users/ImportFromMtnProj'
import { ChartsSectionProps } from '@/components/logbook/ChartsSection'
import { CalendarIcon, TrophyIcon, ListBulletsIcon, RowsIcon, CaretLeft, CaretRight } from '@phosphor-icons/react'

interface UserTicksContentProps {
  username: string
  ticks: TickType[]
}

const PAGE_SIZE = 20

export function UserTicksContent ({ username, ticks }: UserTicksContentProps): React.JSX.Element {
  const t = useTranslations()
  const displayName = useTickLabel()
  const formatTickDate = useTickDate()
  const [currentPage, setCurrentPage] = useState(1)
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')
  const [filterStyle, setFilterStyle] = useState<string>('all')
  const [filterAttemptType, setFilterAttemptType] = useState<string>('all')

  const stats = useMemo(() => {
    if (ticks.length === 0) return null

    const uniqueStyles = new Set(ticks.map(t => t.style).filter(Boolean))
    const uniqueAttemptTypes = new Set(ticks.map(t => t.attemptType).filter(Boolean))
    const sortedByDate = sortTicksByDateDesc(ticks)
    const latestTick = sortedByDate.find(t => isValidTickDate(t.dateClimbed))

    return {
      total: ticks.length,
      styles: Array.from(uniqueStyles),
      attemptTypes: Array.from(uniqueAttemptTypes),
      latestDate: latestTick?.dateClimbed ?? null
    }
  }, [ticks])

  const filteredTicks = useMemo(() => {
    let filtered = [...ticks]

    if (filterStyle !== 'all') {
      filtered = filtered.filter(t => t.style === filterStyle)
    }

    if (filterAttemptType !== 'all') {
      filtered = filtered.filter(t => t.attemptType === filterAttemptType)
    }

    return sortTicksByDateDesc(filtered)
  }, [ticks, filterStyle, filterAttemptType])

  const totalPages = Math.ceil(filteredTicks.length / PAGE_SIZE)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const displayedTicks = filteredTicks.slice(startIndex, startIndex + PAGE_SIZE)

  // Reset to page 1 when filters change
  const handleFilterChange = (type: 'style' | 'attemptType', value: string): void => {
    if (type === 'style') {
      setFilterStyle(value)
    } else {
      setFilterAttemptType(value)
    }
    setCurrentPage(1)
  }

  return (
    <>
      {ticks?.length !== 0 && <ChartsSection tickList={ticks} />}

      <section className='max-w-screen-2xl mx-auto px-4 py-8 lg:px-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6'>
            <div>
              <h1 className='text-3xl font-bold mb-2'>{t('Logbook.title', { name: username })}</h1>
              {stats != null && (
                <div className='flex flex-wrap items-center gap-4 text-sm text-base-content/70'>
                  <div className='flex items-center gap-1.5'>
                    <TrophyIcon className='w-4 h-4' />
                    <span>{t('Logbook.ticksTotal', { count: stats.total })}</span>
                  </div>
                  {stats.latestDate != null && (
                    <div className='flex items-center gap-1.5'>
                      <CalendarIcon className='w-4 h-4' />
                      <span>{t('Logbook.last')} {formatTickDate(stats.latestDate)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className='flex items-center gap-3'>
              <ImportFromMtnProj username={username} />
              <Link href={`/u/${username}`} className='btn btn-xs md:btn-sm btn-outline'>
                {t('Logbook.profile')}
              </Link>
            </div>
          </div>

          {/* Filters and View Toggle */}
          <div className='flex flex-col md:flex-row gap-4 items-start md:items-center justify-between'>
            <div className='flex flex-wrap gap-2'>
              {stats != null && stats.styles.length > 1 && (
                <select
                  className='select select-sm select-bordered'
                  aria-label={t('Logbook.style')}
                  value={filterStyle}
                  onChange={(e) => handleFilterChange('style', e.target.value)}
                >
                  <option value='all'>{t('Logbook.allStyles')}</option>
                  {stats.styles.map(style => (
                    <option key={style} value={style}>{displayName(style)}</option>
                  ))}
                </select>
              )}

              {stats != null && stats.attemptTypes.length > 1 && (
                <select
                  className='select select-sm select-bordered'
                  aria-label={t('Logbook.attempt')}
                  value={filterAttemptType}
                  onChange={(e) => handleFilterChange('attemptType', e.target.value)}
                >
                  <option value='all'>{t('Logbook.allTypes')}</option>
                  {stats.attemptTypes.map(type => (
                    <option key={type} value={type}>{displayName(type)}</option>
                  ))}
                </select>
              )}

              {(filterStyle !== 'all' || filterAttemptType !== 'all') && (
                <button
                  className='btn btn-sm btn-ghost'
                  onClick={() => {
                    setFilterStyle('all')
                    setFilterAttemptType('all')
                    setCurrentPage(1)
                  }}
                >
                  {t('Logbook.clear')}
                </button>
              )}
            </div>

            <div className='btn-group'>
              <button
                className={`btn btn-sm ${viewMode === 'cards' ? 'btn-active' : 'btn-outline'}`}
                onClick={() => setViewMode('cards')}
                aria-label={t('Logbook.cards')}
              >
                <ListBulletsIcon className='w-4 h-4' />
              </button>
              <button
                className={`btn btn-sm ${viewMode === 'table' ? 'btn-active' : 'btn-outline'}`}
                onClick={() => setViewMode('table')}
                aria-label={t('Logbook.table')}
              >
                <RowsIcon className='w-4 h-4' />
              </button>
            </div>
          </div>

          {filteredTicks.length !== ticks.length && (
            <div className='mt-3 text-sm text-base-content/70'>
              {t('Logbook.showing', { visible: filteredTicks.length, count: ticks.length })}
            </div>
          )}
        </div>

        {/* Content */}
        {ticks?.length > 0
          ? (
            <>
              {viewMode === 'cards'
                ? <CardsView ticks={displayedTicks} />
                : <TableView ticks={displayedTicks} />}

              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              )}
            </>
            )
          : (
            <div className='text-center py-16'>
              <TrophyIcon className='w-16 h-16 mx-auto mb-4 text-base-content/20' />
              <h3 className='text-xl font-semibold mb-2'>{t('Logbook.empty')}</h3>
              <p className='text-base-content/70 mb-4'>{t('Logbook.start')}</p>
              <ImportFromMtnProj username={username} />
            </div>
            )}
      </section>
    </>
  )
}

function CardsView ({ ticks }: { ticks: TickType[] }): React.JSX.Element {
  return (
    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
      {ticks.map((tick) => (
        <TickCard key={tick._id} tick={tick} />
      ))}
    </div>
  )
}

function TableView ({ ticks }: { ticks: TickType[] }): React.JSX.Element {
  const t = useTranslations()
  return (
    <div className='overflow-x-auto'>
      <table className='table table-zebra'>
        <thead>
          <tr>
            <th>{t('Common.climb')}</th>
            <th>{t('Common.grade')}</th>
            <th className='hidden md:table-cell'>{t('Logbook.style')}</th>
            <th className='hidden lg:table-cell'>{t('Common.type')}</th>
            <th>{t('Common.date')}</th>
          </tr>
        </thead>
        <tbody>
          {ticks.map((tick) => (
            <TickRow key={tick._id} tick={tick} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TickCard ({ tick }: { tick: TickType }): React.JSX.Element {
  const displayName = useTickLabel()
  const formatTickDate = useTickDate()
  const { name, climbId, dateClimbed, grade, style, attemptType, notes } = tick

  return (
    <Link
      href={`/climb/${climbId}`}
      className='card bg-base-100 border border-base-300 hover:border-primary hover:shadow-lg transition-all'
    >
      <div className='card-body p-4'>
        <h3 className='card-title text-base font-semibold line-clamp-2'>{decodeHtmlEntities(name)}</h3>

        <div className='flex flex-wrap gap-2 my-2'>
          <div className='badge badge-lg badge-primary'>{grade}</div>
          {style != null && style !== '' && <div className='badge badge-outline'>{displayName(style)}</div>}
          {attemptType != null && attemptType !== '' && <div className='badge badge-outline badge-success'>{displayName(attemptType)}</div>}
        </div>

        {notes != null && notes !== '' && (
          <p className='text-sm text-base-content/70 line-clamp-2 mb-2'>{notes}</p>
        )}

        <div className='text-xs text-base-content/60 flex items-center gap-1'>
          <CalendarIcon className='w-3.5 h-3.5' />
          {formatTickDate(dateClimbed)}
        </div>
      </div>
    </Link>
  )
}

function TickRow ({ tick }: { tick: TickType }): React.JSX.Element {
  const displayName = useTickLabel()
  const formatTickDate = useTickDate()
  const { name, climbId, dateClimbed, grade, style, attemptType } = tick

  return (
    <tr className='hover'>
      <td>
        <Link href={`/climb/${climbId}`} className='link link-hover font-medium'>
          {decodeHtmlEntities(name)}
        </Link>
      </td>
      <td>
        <div className='badge badge-primary badge-sm'>{grade}</div>
      </td>
      <td className='hidden md:table-cell'>
        {style != null && style !== '' && <div className='badge badge-outline badge-sm'>{displayName(style)}</div>}
      </td>
      <td className='hidden lg:table-cell'>
        {attemptType != null && attemptType !== '' && <div className='badge badge-success badge-outline badge-sm'>{displayName(attemptType)}</div>}
      </td>
      <td className='text-sm text-base-content/70'>
        {formatTickDate(dateClimbed)}
      </td>
    </tr>
  )
}

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

function Pagination ({ currentPage, totalPages, onPageChange }: PaginationProps): React.JSX.Element {
  const t = useTranslations()
  const getPageNumbers = (): Array<number | string> => {
    const pages: Array<number | string> = []
    const showEllipsisStart = currentPage > 3
    const showEllipsisEnd = currentPage < totalPages - 2

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      pages.push(1)

      if (showEllipsisStart) {
        pages.push('...')
      }

      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)

      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) {
          pages.push(i)
        }
      }

      if (showEllipsisEnd) {
        pages.push('...')
      }

      if (!pages.includes(totalPages)) {
        pages.push(totalPages)
      }
    }

    return pages
  }

  return (
    <div className='flex justify-center items-center gap-2 mt-8'>
      <button
        className='btn btn-sm btn-outline'
        aria-label={t('Common.previous')}
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        <CaretLeft className='w-4 h-4' />
      </button>

      <div className='flex gap-1'>
        {getPageNumbers().map((page, index) => (
          typeof page === 'number'
            ? (
              <button
                key={page}
                className={`btn btn-sm ${currentPage === page ? 'btn-primary' : 'btn-outline'}`}
                aria-current={currentPage === page ? 'page' : undefined}
                onClick={() => onPageChange(page)}
              >
                {page}
              </button>
              )
            : (
              <span key={`ellipsis-${index}`} className='px-2 py-1'>...</span>
              )
        ))}
      </div>

      <button
        className='btn btn-sm btn-outline'
        aria-label={t('Common.next')}
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        <CaretRight className='w-4 h-4' />
      </button>
    </div>
  )
}

const ChartsSection = dynamic<ChartsSectionProps>(
  async () =>
    await import('@/components/logbook/ChartsSection').then(
      module => module.default), { ssr: false }
)
