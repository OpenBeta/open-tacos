import { createTranslator } from 'next-intl'
import { getCatalog } from '../i18n/messages'

export const english = createTranslator(getCatalog('en'))
export const spanish = createTranslator(getCatalog('es'))
