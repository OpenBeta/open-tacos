import { useTranslations } from 'next-intl'
import { useEffect, type JSX } from 'react'
import { ClimbDisciplineRecord } from '../js/types'
import TableView from './ui/TableView'
import Toggle from './ui/Toggle'

interface DisciplineGroupProps {
  defaultTypes: Partial<ClimbDisciplineRecord>
  climbTypes: Partial<ClimbDisciplineRecord>
  setClimbTypes: Function
}

const DisciplineGroup = ({ climbTypes, setClimbTypes, defaultTypes }: DisciplineGroupProps): JSX.Element => {
  const t = useTranslations()
  useEffect(() => { // if doesn't match, set everything to default
    if (JSON.stringify(climbTypes) !== JSON.stringify(defaultTypes)) {
      setClimbTypes({ ...defaultTypes })
    }
  }, [])

  return (
    <TableView divider>
      <Toggle
        label={t('Common.sport')}
        checked={climbTypes.sport ?? false}
        onClick={() => {
          // eslint-disable-next-line
         setClimbTypes({ ...climbTypes, sport: !climbTypes.sport })
        }}
      />

      <Toggle
        checked={climbTypes.trad ?? false}
        label={t('Common.trad')}
        onClick={() => {
          // eslint-disable-next-line
          setClimbTypes({ ...climbTypes, trad: !climbTypes.trad })
        }}
      />
      <Toggle
        checked={climbTypes.tr ?? false}
        label={t('Common.rope')}
        onClick={() => {
          // eslint-disable-next-line
          setClimbTypes({ ...climbTypes, tr: !climbTypes.tr })
        }}
      />
      <Toggle
        checked={climbTypes.bouldering ?? false}
        label={t('Common.bouldering')}
        onClick={() => {
          // eslint-disable-next-line
          setClimbTypes({ ...climbTypes, bouldering: !climbTypes.bouldering })
        }}
      />
    </TableView>
  )
}

export default DisciplineGroup
