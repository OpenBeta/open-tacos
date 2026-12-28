import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import { QuestionMarkCircleIcon } from '@heroicons/react/24/outline'
import { RulesType } from '../../../js/types'
import Input from '../../ui/form/Input'
import Tooltip from '../../ui/Tooltip'

export const legacyFaRules = (t: Translator): RulesType => ({
  maxLength: {
    value: 100,
    message: t('Editor.maxCharacters')
  }

})

/**
 * A reusable react-hook-form input for updating FA field.
 *
 * Why naming this 'legacy'?   We'll introduce a more robust UI to add new and tag existing
 *  first ascenionists to better catalog climbs.
 */
export const LegacyFAInput: React.FC = () => {
  const t = useTranslations()
  return (
    <Input
      label={t('Editor.firstAscentLabel')}
      labelAlt={
        <Tooltip
          content={<div>{t('Editor.examples')}  <strong>Jane Doe 08/1993</strong> {t('Common.or')} <br /><strong>Yamada Hanako, Jean Dupont, 02/2023</strong><br />{t('Editor.leaveBlank')}</div>}
        >
          <QuestionMarkCircleIcon className='text-info w-5 h-5' />
        </Tooltip>
        }
      name='legacyFA'
      placeholder='Yamada Hanako, Jean Dupont, 02/2023'
      registerOptions={legacyFaRules(t)}
    />
  )
}
