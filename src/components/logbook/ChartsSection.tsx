import { TickType } from '../../js/types'
import { isDatedTick, sortTicksByDateAsc } from '../../js/tickDate'
import ActivityHeat from './ActivityHeat'
import DifficultyPyramid from './DifficultyPyramid'
import OverviewChart from './OverviewChart'
import Stats from './Stats'
export interface ChartsSectionProps {
  tickList: TickType[]
}
const ChartsSection: React.FC<ChartsSectionProps> = ({ tickList }) => {
  const sortedList = sortTicksByDateAsc(tickList)
  const datedList = sortedList.filter(isDatedTick)
  return (
    <section className='flex flex-col gap-6'>
      <Stats tickList={sortedList} />
      <ActivityHeat tickList={datedList} />
      <OverviewChart tickList={datedList} />
      <DifficultyPyramid tickList={sortedList} />
    </section>
  )
}

export default ChartsSection
