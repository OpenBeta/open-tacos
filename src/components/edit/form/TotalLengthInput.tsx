import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { RulesType } from '../../../js/types'
import Input from '../../ui/form/Input'

export const climbLengthRules = (t: Translator): RulesType => ({
  min: {
    value: 1,
    message: t('Editor.lengthHelp')
  },
  max: {
    value: 9999,
    message: t('Editor.lengthHelp')
  },

  valueAsNumber: true
})

/**
 * Reusable react-hook-form input for setting climb length
 */
export const TotalLengthInput: React.FC = () => {
  const t = useTranslations()
  return (
    <Input
      label={t('Editor.length')}
      unitLabel={t('Editor.meters')}
      name='length'
      placeholder={t('Editor.lengthExample')}
      registerOptions={climbLengthRules(t)}
      type='number'
      affixClassname='bg-gray-200'
    />
  )
}
