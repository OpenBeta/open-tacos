import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse, TYPE, type MessageFormatElement } from '@formatjs/icu-messageformat-parser'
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

function argumentsOf (nodes: MessageFormatElement[]): string[] {
  const args = new Set<string>()
  function visit (elements: MessageFormatElement[]): void {
    for (const node of elements) {
      if (node.type === TYPE.literal || node.type === TYPE.pound) continue
      args.add(`${node.type}:${node.value}`)
      if (node.type === TYPE.tag) visit(node.children)
      if (node.type === TYPE.select || node.type === TYPE.plural) {
        for (const [key, option] of Object.entries(node.options)) {
          if (node.type === TYPE.select) args.add(`${node.value}=${key}`)
          visit(option.value)
        }
      }
    }
  }
  visit(nodes)
  return [...args].sort()
}

function messageMap (catalog: typeof en): Map<string, string> {
  return new Map(Object.entries(catalog).flatMap(([namespace, messages]) =>
    Object.entries(messages).map(([key, value]): [string, string] => [namespace + '.' + key, value])))
}

it('parses the JSON and ICU in each catalog, including arguments, rich text and select cases', () => {
  const source = messageMap(en)
  const identical: string[] = []
  for (const [key, value] of messageMap(es)) {
    const original = source.get(key) as string
    if (value === original) identical.push(key)
    expect({ key, args: argumentsOf(parse(value)) }).toEqual({ key, args: argumentsOf(parse(original)) })
  }
  // Shared words in English and Spanish. Review additions instead of silently copying English.
  expect(identical.sort()).toEqual(['Basecamp.roles', 'Common.error', 'Common.totalLabel', 'Editor.total', 'Ticks.Flash'])
})

function sourceFiles (dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('__') || entry.name === 'tests' || entry.name.includes('.test.')) return []
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.[tj]sx?$/.test(entry.name) ? [path] : []
  })
}

it('uses every catalog entry in application code', () => {
  // SearchHeading and NoResults use t(section) with a finite set of search result types.
  const used = new Set(['Search.Climbs', 'Search.Areas', 'Search.FA', 'Search.Address'])
  for (const file of sourceFiles(join(process.cwd(), 'src'))) {
    const source = readFileSync(file, 'utf8')
    const namespaces = Array.from(source.matchAll(/(?:useTranslations\(|namespace:\s*)['"](\w+)['"]/g), match => match[1])
    for (const [, key] of source.matchAll(/\bt(?:\.rich)?\(\s*['"]([\w.]+)['"]/g)) {
      if (key.includes('.')) used.add(key)
      else namespaces.forEach(namespace => used.add(namespace + '.' + key))
    }
  }
  expect([...messageMap(en).keys()].filter(key => !used.has(key))).toEqual([])
})
