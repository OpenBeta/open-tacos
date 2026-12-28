import type { Translator } from '@/i18n/translator'
import { validate as uuidValidate } from 'uuid'

export const uuidValidation = (t: Translator): { validate: (value: string) => boolean | string } => ({
  validate: (value: string) => {
    return conjoinedStringToArray(value).every(uuidValidate) || t('Basecamp.invalidIds')
  }
})

/**
 * Convert comma-separated string to array.
 * Notably, '' and ',' return [].
 */
export function conjoinedStringToArray (conjoined: string): string[] {
  return conjoined.split(',').map(s => s.trim()).filter(s => s !== '')
}
