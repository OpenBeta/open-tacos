import { useTranslations } from 'next-intl'
import { useState, useCallback, type JSX } from 'react'
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline'
import { actions, cragFiltersStore } from '../../../js/stores'
import { RadiusRangeSlider, radiusRangeToString, prettifyLabel } from '../../ui/RadiusRangeSlider'
import FilterPopover, { MinMax } from '../../ui/FilterPopover'
import TableView from '../../ui/TableView'

interface RadiusFilterProps {
  isMobile?: boolean
}

const RadiusFilter = ({ isMobile = true }: RadiusFilterProps): JSX.Element => {
  const t = useTranslations()
  const initial = cragFiltersStore.use.radius()
  const [range, setRange] = useState(initial)

  const applyFn = useCallback(async (): Promise<any> => {
    await actions.filters.updateRadius(range)
  }, [range]
  )

  const { min, max } = radiusRangeToString(t, range)
  return (
    <FilterPopover
      mobileLabel={<AdjustmentsHorizontalIcon className='w-4 h-4' />}
      label={prettifyLabel(t, initial)}
      shortHeader={t('Filters.radius')}
      header={t('Filters.chooseRadius')}
      minMax={<MinMax min={min} max={max} />}
      onApply={applyFn}
      isMobile={isMobile}
    >
      <TableView paddingClass={TableView.PADDING_MD}>
        <RadiusRangeSlider
          onChange={setRange} defaultValue={initial.rangeIndices}
        />
      </TableView>
    </FilterPopover>
  )
}

export default RadiusFilter
