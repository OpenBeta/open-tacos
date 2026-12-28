import { saveAs } from 'file-saver'
import { format, parseISO } from 'date-fns'
import {
  orgsToCsv,
  usersToCsv,
  saveAsCSVFile
} from '../csv'

jest.mock('file-saver', () => ({
  saveAs: jest.fn()
}))

const mockedSaveAs = saveAs as jest.Mock

describe('csv export helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns empty string for missing collections', () => {
    expect(orgsToCsv(undefined)).toBe('')
    expect(usersToCsv(undefined)).toBe('')
  })

  it('serializes organizations with dates and content fields', () => {
    const createdAt = new Date('2024-02-03T12:00:00Z')
    const updatedAt = new Date('2024-03-04T12:00:00Z')
    const org: any = {
      orgId: 'org-1',
      orgType: 'crag',
      displayName: 'Climbers Club',
      associatedAreaIds: ['a1', 'a2'],
      excludedAreaIds: [],
      createdAt,
      updatedAt,
      content: {
        website: 'https://climbers.test',
        instagramLink: '@climbers',
        description: 'Friendly club',
        donationLink: 'https://donate.test',
        email: 'hello@climbers.test'
      }
    }

    const csv = orgsToCsv([org, { ...org, orgId: 'org-2', createdAt: null, updatedAt: null }])
    const rows = csv.split('\r\n')
    expect(rows).toHaveLength(2)
    const first = rows[0].split('|')
    expect(first[0]).toBe('"org-1"')
    expect(first[1]).toBe('"crag"')
    expect(first[2]).toBe('"Climbers Club"')
    expect(first[3]).toBe('["a1","a2"]')
    expect(first[5]).toBe('"https://climbers.test"')
    expect(first[6]).toBe('"@climbers"')
    expect(first[7]).toBe('"Friendly club"')
    expect(first[8]).toBe('"https://donate.test"')
    expect(first[9]).toBe('"hello@climbers.test"')
    expect(first[10]).toBe(JSON.stringify(format(createdAt, 'P')))
    expect(first[11]).toBe(JSON.stringify(format(updatedAt, 'P')))
    const second = rows[1].split('|')
    expect(second[10]).toBe('""')
    expect(second[11]).toBe('""')
  })

  it('serializes users and formats auth timestamps', () => {
    const createdAt = '2024-05-06T10:20:30.000Z'
    const lastLogin = '2024-06-07T08:09:10.000Z'
    const users = [
      { email: 'alice@example.com', created_at: createdAt, last_login: lastLogin },
      { email: 'bob@example.com', created_at: null, last_login: '' },
      {}
    ]
    const rows = usersToCsv(users).split('\r\n')
    expect(rows).toHaveLength(3)
    const first = rows[0].split('|')
    expect(first[0]).toBe('"alice@example.com"')
    expect(first[1]).toBe(JSON.stringify(format(parseISO(createdAt), 'P')))
    expect(first[2]).toBe(JSON.stringify(format(parseISO(lastLogin), 'P')))
    expect(rows[1]).toBe('"bob@example.com"|""|""')
    expect(rows[2]).toBe('""|""|""')
  })

  it('saves CSV data as a Blob via file-saver', () => {
    saveAsCSVFile('a|b\r\n1|2', 'export.csv')
    expect(mockedSaveAs).toHaveBeenCalledTimes(1)
    const [blob, filename] = mockedSaveAs.mock.calls[0]
    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('text/csv;charset=utf-8')
    expect(filename).toBe('export.csv')
  })
})
