import type { Translator } from '@/i18n/translator'
import { RulesType } from '@/js/types'

export const climbNameRules = (t: Translator): RulesType => ({
  required: t('Validation.nameRequired'),
  minLength: {
    value: 2,
    message: t('Validation.minTwo')
  },
  maxLength: {
    value: 120,
    message: t('Validation.maxName')
  }
})

export const climbDescriptionRules = (t: Translator): RulesType => ({
  maxLength: {
    value: 3500,
    message: t('Validation.maxDescription')
  }
})

export const climbLocationRules = (t: Translator): RulesType => ({
  maxLength: {
    value: 3500,
    message: t('Validation.maxDescription')
  }
})

export const climbProtectionRules = (t: Translator): RulesType => ({
  maxLength: {
    value: 800,
    message: t('Validation.maxProtection')
  }
})
