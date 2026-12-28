import type { Translator } from './translator'

// The grade and CSV parsers also run outside React. Localize their diagnostics at display time.
export function validationMessage (t: Translator, message: string): string {
  switch (message) {
    case 'Invalid grade': return t('Edit.invalidGrade')
    case 'Grade scale not supported for this context': return t('Editor.scaleUnsupported')
    case 'Format error': return t('Editor.badFormat')
    case 'Grade not set': return t('Editor.gradeMissing')
    case 'Missing grade': return t('Common.missingGrade')
    case 'Unknown climb ID. Remove UUID to create a new climb.': return t('Editor.unknownId')
    case 'Disciplines formatting error.  Valid codes: B S T TR A.': return t('Editor.codesError')
    case 'Disciplines not set': return t('Editor.noDiscipline')
    default: return message
  }
}
