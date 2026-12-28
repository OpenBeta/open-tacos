/**
 * @jest-environment node
 */
import {
  chunkTicks,
  MAX_IMPORT_TICKS_PER_BATCH
} from '../utils'

describe('chunkTicks', () => {
  it('returns no batches for an empty list', () => {
    expect(chunkTicks([])).toEqual([])
  })

  it('splits by row-count cap and preserves order', () => {
    const ticks = Array.from({ length: 7 }, (_, id) => ({ id }))
    const batches = chunkTicks(ticks, { maxBatchSize: 3 })
    expect(batches.map(b => b.length)).toEqual([3, 3, 1])
    expect(batches.flat()).toEqual(ticks)
  })

  it('uses default batch size for large lists', () => {
    const ticks = Array.from({ length: MAX_IMPORT_TICKS_PER_BATCH + 1 }, (_, id) => ({ id }))
    const batches = chunkTicks(ticks)
    expect(batches.map(b => b.length)).toEqual([MAX_IMPORT_TICKS_PER_BATCH, 1])
    expect(batches.flat()).toEqual(ticks)
  })

  it('splits by serialized byte cap when row count is not the limiter', () => {
    const ticks = Array.from({ length: 5 }, (_, id) => ({ id, notes: 'x'.repeat(20) }))
    const maxBatchBytes = Buffer.byteLength(JSON.stringify(ticks.slice(0, 2)))
    const batches = chunkTicks(ticks, { maxBatchSize: 100, maxBatchBytes })
    expect(batches.map(b => b.length)).toEqual([2, 2, 1])
    expect(batches.flat()).toEqual(ticks)
    for (const batch of batches) {
      expect(Buffer.byteLength(JSON.stringify(batch))).toBeLessThanOrEqual(maxBatchBytes)
    }
  })

  it('keeps a single oversized tick in its own batch and continues afterwards', () => {
    const small = { notes: 'a' }
    const big = { notes: 'x'.repeat(1000) }
    const maxBatchBytes = Buffer.byteLength(JSON.stringify(small))
    const batches = chunkTicks([small, big, small], { maxBatchBytes })
    expect(batches).toEqual([[small], [big], [small]])
  })
})
