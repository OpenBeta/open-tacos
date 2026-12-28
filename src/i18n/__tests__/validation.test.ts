import { english, spanish } from '@/tests/translator'
import { validationMessage } from '../validation'
import { countryLabel } from '../countries'

it.each([
  ['Grade not set', 'No se ha indicado el grado'],
  ['Missing grade', 'Sin grado'],
  ['Invalid grade', 'Grado no válido'],
  ['Grade scale not supported for this context', 'Esta escala de grados no está disponible en este contexto.'],
  ['Format error', 'Error de formato'],
  ['Unknown climb ID. Remove UUID to create a new climb.', 'ID de vía desconocido. Elimina el UUID para crear una vía.'],
  ['Disciplines formatting error.  Valid codes: B S T TR A.', 'Formato de disciplinas incorrecto. Códigos válidos: B S T TR A.'],
  ['Disciplines not set', 'No se han especificado las disciplinas'],
  ['5.11a', '5.11a']
])('renders the grade and CSV diagnostic %s in the selected locale', (input, expected) => {
  expect(validationMessage(spanish, input)).toBe(expected)
  expect(validationMessage(english, input)).toBe(input === 'Missing grade' ? 'Grade not set' : input)
})

it('uses the locale for country labels and leaves unrecognized place names alone', () => {
  expect(countryLabel('Germany', 'es')).toBe('Alemania')
  expect(countryLabel('Germany', 'en')).toBe('Germany')
  expect(countryLabel('Smith Rock', 'es')).toBe('Smith Rock')
})
