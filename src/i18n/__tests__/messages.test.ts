import en from '../../../messages/en.json'
import es from '../../../messages/es.json'
import { getCatalog } from '../messages'

function keys (value: unknown): unknown {
  if (typeof value === 'string') {
    expect(value.trim()).not.toBe('')
    return 'string'
  }
  if (value == null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid message')
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, keys(child)]))
}

it('keeps Spanish keys and nonempty messages in sync with the English source', () => {
  expect(keys(es)).toEqual(keys(en))
})

it.each([undefined, 'fr', 'constructor', '__proto__'])('falls back to English for %s', locale => {
  expect(getCatalog(locale)).toEqual({ locale: 'en', messages: en })
})
