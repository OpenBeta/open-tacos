import { useTranslations } from 'next-intl'
import { QuestionMarkCircleIcon } from '@heroicons/react/20/solid'
import { AreaMetadataType, AreaUpdatableFieldsType } from '../../../js/types'
import { RadioGroup } from '../../ui/form'
import Tooltip from '../../ui/Tooltip'
import { EntityIcon } from '@/app/[locale]/(default)/editArea/[slug]/general/components/AreaItem'

import type { JSX } from 'react'

export type AreaTypeFormProp = 'crag' | 'area' | 'boulder'

export interface AreaDesignationRadioGroupProps {
  name?: string
  disabled: boolean
}
/**
 * A react-hook-form radio button group for changing area type (area container vs crag vs boulder)
 * @param name form control name (default: 'areaType')
 * @param name
 */
export const AreaDesignationRadioGroup = ({ name = 'areaType', disabled = false }: AreaDesignationRadioGroupProps): JSX.Element => {
  const t = useTranslations()
  return (
    <RadioGroup
      groupLabel={t('Editor.typeHelp')}
      groupLabelAlt={<ExplainAreaTypeLockTooltip canEdit={!disabled} />}
      name={name}
      disabled={disabled}
      labels={[
        <EntityIcon key='area' type='area' size={28} />,
        <EntityIcon key='crag' type='crag' size={28} />,
        <EntityIcon key='boulder' type='boulder' size={28} />]}
      values={['area', 'crag', 'boulder']}
      labelTips={[t('Editor.group'), t('Editor.ropeRoutes'), t('Editor.problems')]}
      requiredErrorMessage={t('Editor.chooseType')}
    />
  )
}

export const ExplainAreaTypeLockTooltip = ({ canEdit }: { canEdit: boolean }): JSX.Element | null => {
  const t = useTranslations()
  return (
    canEdit
      ? null
      : (
        <Tooltip content={t('Editor.readOnly')}>
          <QuestionMarkCircleIcon className='text-info w-5 h-5' />
        </Tooltip>
        )
  )
}

/**
 * Convert area leaf and boulder DB attributes to form prop.
 */
export const areaDesignationToForm = ({ isBoulder, leaf }: Pick<AreaMetadataType, 'isBoulder' | 'leaf'>): AreaTypeFormProp => {
  if (isBoulder) return 'boulder'
  if (leaf) return 'crag'
  return 'area'
}

/**
 * The converse of `areaDesignationToForm()`, convert form prop to DB attributes.
 */
export const areaDesignationToDb = (attr: AreaTypeFormProp): Pick<AreaUpdatableFieldsType, 'isBoulder' | 'isLeaf'> => {
  switch (attr) {
    case 'boulder':
      return {
        isLeaf: true,
        isBoulder: true
      }
    case 'crag':
      return {
        isLeaf: true,
        isBoulder: false
      }
    default:
      return {
        isLeaf: false,
        isBoulder: false
      }
  }
}
