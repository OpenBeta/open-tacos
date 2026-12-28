import { useTranslations } from 'next-intl'
import FilterPopover from '../../ui/FilterPopover'
import DisciplineGroup from '../../DisciplineGroup'
import { actions, cragFiltersStore } from '../../../js/stores/index'
import { useCallback, useState, type JSX } from 'react'
import { ClimbDisciplineRecord } from '../../../js/types'

interface DisciplineProps {
  isMobile?: boolean
}
/**
 * Discipline Filter Popover
 */
export default function DisciplineFilter ({ isMobile = true }: DisciplineProps): JSX.Element {
  const t = useTranslations()
  const { trad, sport, tr, boulder } = cragFiltersStore.useStore()

  const defaultTypes: Partial<ClimbDisciplineRecord> = { trad, sport, tr, bouldering: boulder }

  const [climbTypes, setClimbTypes] = useState<Partial<ClimbDisciplineRecord>>(defaultTypes)

  const applyFn = useCallback((): void => {
    void actions.filters.updateClimbTypes(climbTypes)
  }, [climbTypes])

  return (
    <FilterPopover
      mobileLabel={t('Filters.types')}
      label={t('Filters.types')}
      shortHeader={t('Common.disciplines')}
      header={t('Filters.disciplines')}
      onApply={applyFn}
      isMobile={isMobile}
    >
      <DisciplineGroup setClimbTypes={setClimbTypes} climbTypes={climbTypes} defaultTypes={defaultTypes} />
    </FilterPopover>
  )
}
