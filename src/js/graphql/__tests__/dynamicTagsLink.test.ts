import { dynamicTagsLink } from '../dynamicTagsLink'

describe('dynamicTagsLink', () => {
  it('adds fetchOptions.next.tags when dynamicTag is present', () => {
    const operation = {
      getContext: jest.fn(() => ({ dynamicTag: 'areaId=area-1' })),
      setContext: jest.fn()
    }
    const response = { data: { ok: true } }
    const forward = jest.fn(() => response)

    const result = (dynamicTagsLink as any).request(operation, forward)

    expect(result).toBe(response)
    expect(forward).toHaveBeenCalledWith(operation)
    expect(operation.setContext).toHaveBeenCalledTimes(1)
    const updateContext = operation.setContext.mock.calls[0][0]
    expect(updateContext({ headers: { 'x-test': '1' } })).toEqual({
      headers: { 'x-test': '1' },
      fetchOptions: {
        next: {
          tags: ['areaId=area-1']
        }
      }
    })
    expect(updateContext({})).toEqual({
      headers: {},
      fetchOptions: {
        next: {
          tags: ['areaId=area-1']
        }
      }
    })
  })

  it('leaves the operation context untouched when dynamicTag is absent', () => {
    const operation = {
      getContext: jest.fn(() => ({})),
      setContext: jest.fn()
    }
    const response = { data: { ok: true } }
    const forward = jest.fn(() => response)

    expect((dynamicTagsLink as any).request(operation, forward)).toBe(response)
    expect(operation.setContext).not.toHaveBeenCalled()
  })
})
