import { useTranslations } from 'next-intl'
import { useState, useCallback, type JSX } from 'react'
import FilterPopover, { MinMax } from '../../ui/FilterPopover'
import BoulderRangeSlider, { BOULDER_DEFS } from '../../ui/BoulderRangeSlider'
import { actions, cragFiltersStore } from '../../../js/stores'
import TableView from '../../ui/TableView'

interface BoulderRangeFilterProps {
  isMobile?: boolean
}

/**
 * Boulder climb grade range selector
 */
const BoulderRangeFilter = ({ isMobile = true }: BoulderRangeFilterProps): JSX.Element => {
  const t = useTranslations()
  const initialRange = cragFiltersStore.use.boulderRange()
  const [range, setRange] = useState(initialRange)

  const applyFn = useCallback((): void => {
    void actions.filters.updateBoulderRange(range)
  }, [range]
  )

  const displayRange = cragFiltersStore.get.displayBoulderRange()
  return (
    <FilterPopover
      mobileLabel={t('Filters.vGrade')}
      label={`${displayRange[0]} - ${displayRange[1]}`}
      shortHeader={t('Filters.range')}
      header={t('Filters.chooseGrade')}
      minMax={
        <MinMax
          min={BOULDER_DEFS[range[0]].label}
          max={BOULDER_DEFS[range[1]].label}
        />
      }
      onApply={applyFn}
      isMobile={isMobile}
    >
      <TableView paddingClass={TableView.PADDING_MD}>
        <BoulderRangeSlider onChange={setRange} defaultValue={initialRange} />
      </TableView>
    </FilterPopover>
  )
}

export default BoulderRangeFilter
