/**
 * @jest-environment node
 */
import axios from 'axios'
import { NextRequest } from 'next/server'
import { graphqlClient } from '../../../../../js/graphql/Client'
import { MUTATION_IMPORT_TICKS, MUTATION_IMPORT_TICKS_APPEND } from '../../../../../js/graphql/gql/fragments'
import { updateUser } from '../../../../../js/auth/ManagementClient'
import { PREDEFINED_HEADERS } from '../../../../../js/auth/withUserAuth'
import { POST } from '../route'

jest.mock('../../../../../js/auth/withUserAuth', () => ({
  withUserAuth: (handler: any) => handler,
  PREDEFINED_HEADERS: {
    user_uuid: 'x-user-uuid',
    auth0_id: 'x-auth0-id',
    access_token: 'x-access-token'
  }
}))

jest.mock('axios')
jest.mock('../../../../../js/auth/ManagementClient', () => ({
  updateUser: jest.fn().mockResolvedValue({})
}))
jest.mock('../../../../../js/graphql/Client', () => ({
  graphqlClient: {
    mutate: jest.fn().mockResolvedValue({})
  }
}))

/** Build a minimal POST NextRequest with the required auth headers and a profileUrl body. */
function buildRequest (profileUrl: string): NextRequest {
  return new NextRequest('http://localhost:3000/api/user/bulkImportTicks', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [PREDEFINED_HEADERS.user_uuid]: 'test-user-uuid',
      [PREDEFINED_HEADERS.auth0_id]: 'auth0|123456'
    },
    body: JSON.stringify({ profileUrl })
  })
}

function buildCsv (rowCount: number): string {
  const header = 'Date,Route,Rating,Notes,URL,Pitches,Location,Avg Stars,Your Stars,Style,Lead Style,Route Type,Your Rating,Length,Rating Code'
  const rows = Array.from({ length: rowCount }, (_, i) => {
    const day = String((i % 28) + 1).padStart(2, '0')
    return `2026-04-${day},Route ${i},5.9,,https://www.mountainproject.com/route/${105000000 + i}/route-${i},1,Crag,3,3,Send,Redpoint,Sport,5.9,60,900`
  })
  return [header, ...rows].join('\n')
}

describe('POST /api/user/bulkImportTicks – regression tests for Issue #1456', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('stores dateClimbed as noon UTC and preserves the date across North American timezones', async () => {
    const mockCsv = [
      'Date,Route,Rating,Notes,URL,Pitches,Location,Avg Stars,Your Stars,Style,Lead Style,Route Type,Your Rating,Length,Rating Code',
      '2026-04-03,I Am The Walrus,5.10a,Great route,https://www.mountainproject.com/route/105748490/i-am-the-walrus,1,Red River Gorge,3.5,4,Send,Redpoint,Sport,5.10a,70,1050'
    ].join('\n')

    ;(axios.create as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue({ status: 200, data: mockCsv })
    })

    const response = await POST(buildRequest('105748490/user-name'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ count: 1 })

    expect(graphqlClient.mutate).toHaveBeenCalledTimes(1)
    const { mutation, variables: { input: importedTicks } } = (graphqlClient.mutate as jest.Mock).mock.calls[0][0]
    expect(mutation).toBe(MUTATION_IMPORT_TICKS)

    expect(importedTicks).toHaveLength(1)
    const tick = importedTicks[0]
    expect(tick.name).toBe('I Am The Walrus')
    expect(tick.source).toBe('MP')

    // Core fix assertion: dateClimbed must be stored at noon UTC, not midnight UTC.
    expect(tick.dateClimbed).toBeInstanceOf(Date)
    expect(tick.dateClimbed.toISOString()).toBe('2026-04-03T12:00:00.000Z')

    // Across all North American timezones the date must display as April 3, not April 2.
    const usTimezones = [
      'America/New_York', // EDT UTC-4
      'America/Chicago', // CDT UTC-5
      'America/Denver', // MDT UTC-6
      'America/Los_Angeles', // PDT UTC-7
      'America/Anchorage', // AKDT UTC-8
      'Pacific/Honolulu' // HST UTC-10
    ]
    for (const timeZone of usTimezones) {
      expect(tick.dateClimbed.toLocaleDateString('en-US', { timeZone })).toBe('4/3/2026')
    }

    expect(updateUser).toHaveBeenCalledWith('auth0|123456', { ticksImported: true })
  })

  it('silently skips rows with an impossible date and imports only valid rows', async () => {
    const mockCsv = [
      'Date,Route,Rating,Notes,URL,Pitches,Location,Avg Stars,Your Stars,Style,Lead Style,Route Type,Your Rating,Length,Rating Code',
      // Row 1: impossible date (February 31 doesn't exist)
      '2026-02-31,Nonexistent Route,5.9,,https://www.mountainproject.com/route/105000000/nonexistent-route,1,Crag,3,3,Solo,,Sport,5.9,60,900',
      // Row 2: valid date
      '2026-04-03,I Am The Walrus,5.10a,Great route,https://www.mountainproject.com/route/105748490/i-am-the-walrus,1,Red River Gorge,3.5,4,Send,Redpoint,Sport,5.10a,70,1050'
    ].join('\n')

    ;(axios.create as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue({ status: 200, data: mockCsv })
    })

    const response = await POST(buildRequest('105748490/user-name'))
    expect(response.status).toBe(200)
    // Only the valid row should be counted; the impossible-date row is silently skipped.
    expect(await response.json()).toEqual({ count: 1 })

    const { variables: { input: importedTicks } } = (graphqlClient.mutate as jest.Mock).mock.calls[0][0]
    expect(importedTicks).toHaveLength(1)
    expect(importedTicks[0].name).toBe('I Am The Walrus')
    expect(importedTicks[0].dateClimbed.toISOString()).toBe('2026-04-03T12:00:00.000Z')
    expect(importedTicks[0].dateClimbed.toLocaleDateString('en-US', { timeZone: 'America/Denver' })).toBe('4/3/2026')
  })

  it('drops unknown styles and attempt types but keeps the ticks', async () => {
    const buildRow = (style: string, leadStyle: string, routeType: string): string =>
      `2026-04-03,Route,5.9,,https://www.mountainproject.com/route/105000000/route,1,Crag,3,3,${style},${leadStyle},${routeType},5.9,60,900`
    const mockCsv = [
      'Date,Route,Rating,Notes,URL,Pitches,Location,Avg Stars,Your Stars,Style,Lead Style,Route Type,Your Rating,Length,Rating Code',
      buildRow('Lead', 'Onsight', 'Sport'),
      buildRow('Lead', 'Fell/Hung', 'Trad'),
      buildRow('Follow', '', 'Trad'),
      buildRow('Flash', '', 'Boulder'),
      buildRow('Lead', 'Unknown', 'Sport'),
      buildRow('Unknown', '', 'Sport'),
      buildRow('Send', '', 'Sport')
    ].join('\n')

    ;(axios.create as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue({ status: 200, data: mockCsv })
    })

    const response = await POST(buildRequest('105748490/user-name'))
    expect(await response.json()).toEqual({ count: 7 })

    const { variables: { input: importedTicks } } = (graphqlClient.mutate as jest.Mock).mock.calls[0][0]
    expect(importedTicks.map((tick: any) => [tick.style, tick.attemptType])).toEqual([
      ['Lead', 'Onsight'],
      ['Lead', 'Attempt'],
      ['Follow', undefined],
      ['Boulder', 'Flash'],
      ['Lead', undefined],
      [undefined, undefined],
      [undefined, undefined]
    ])
  })

  it('splits large imports into sequential replace-first then append batches', async () => {
    const totalTicks = 1001
    ;(axios.create as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue({ status: 200, data: buildCsv(totalTicks) })
    })

    const response = await POST(buildRequest('105748490/user-name'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ count: totalTicks })

    const calls = (graphqlClient.mutate as jest.Mock).mock.calls
    expect(calls).toHaveLength(3)
    expect(calls[0][0].mutation).toBe(MUTATION_IMPORT_TICKS)
    expect(calls[1][0].mutation).toBe(MUTATION_IMPORT_TICKS_APPEND)
    expect(calls[2][0].mutation).toBe(MUTATION_IMPORT_TICKS_APPEND)

    const batches = calls.map(call => call[0].variables.input)
    expect(batches.map((b: any[]) => b.length)).toEqual([500, 500, 1])
    expect(batches.flat()).toHaveLength(totalTicks)
    expect(batches.flat().map((t: any) => t.name)).toEqual(
      Array.from({ length: totalTicks }, (_, i) => `Route ${i}`)
    )
    expect(batches.flat().every((t: any) => t.source === 'MP')).toBe(true)
    expect(updateUser).toHaveBeenCalledTimes(1)
    expect(updateUser).toHaveBeenCalledWith('auth0|123456', { ticksImported: true })
  })

  it('stops remaining batches on failure without marking ticksImported, and retry starts with replace', async () => {
    ;(axios.create as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue({ status: 200, data: buildCsv(501) })
    })
    ;(graphqlClient.mutate as jest.Mock)
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('chunk failed'))

    await expect(POST(buildRequest('105748490/user-name'))).rejects.toThrow('chunk failed')
    expect(graphqlClient.mutate).toHaveBeenCalledTimes(2)
    expect(updateUser).not.toHaveBeenCalled()

    // Retry starts from the replace mutation again.
    ;(graphqlClient.mutate as jest.Mock).mockClear()
    ;(graphqlClient.mutate as jest.Mock).mockResolvedValue({})
    const retryResponse = await POST(buildRequest('105748490/user-name'))
    expect(retryResponse.status).toBe(200)
    const retryCalls = (graphqlClient.mutate as jest.Mock).mock.calls
    expect(retryCalls).toHaveLength(2)
    expect(retryCalls[0][0].mutation).toBe(MUTATION_IMPORT_TICKS)
    expect(retryCalls[1][0].mutation).toBe(MUTATION_IMPORT_TICKS_APPEND)
    expect(updateUser).toHaveBeenCalledTimes(1)
  })

  it('returns 500 if required headers or payload are missing', async () => {
    const req = new NextRequest('http://localhost:3000/api/user/bulkImportTicks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({})
    })

    const response = await POST(req)
    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: 'Internal Server Error' })
  })
})
