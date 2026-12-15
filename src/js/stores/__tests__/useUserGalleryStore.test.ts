import { MediaConnection, MediaWithTags } from '../../types'
import { useUserGalleryStore } from '../useUserGalleryStore'

function makeConnection (ids: string[]): MediaConnection {
  return {
    edges: ids.map(id => ({
      node: { id } as unknown as MediaWithTags,
      cursor: `cursor-${id}`
    })),
    pageInfo: {
      totalItems: ids.length,
      hasNextPage: false,
      endCursor: ids.length > 0 ? `cursor-${ids[ids.length - 1]}` : ''
    }
  }
}

const initialConnection = makeConnection([])

describe('useUserGalleryStore', () => {
  beforeEach(() => {
    useUserGalleryStore.setState({
      mediaConnection: initialConnection,
      uploading: false,
      avatarUrl: ''
    })
  })

  it('sets avatar url and uploading flags', () => {
    useUserGalleryStore.getState().setAvatarUrl('https://example.com/avatar.jpg')
    useUserGalleryStore.getState().setUploading(true)

    expect(useUserGalleryStore.getState().avatarUrl).toBe('https://example.com/avatar.jpg')
    expect(useUserGalleryStore.getState().uploading).toBe(true)
  })

  it('prepends media edges with addToFront', () => {
    useUserGalleryStore.setState({ mediaConnection: makeConnection(['2']) })
    const next = makeConnection(['1'])

    useUserGalleryStore.getState().addToFront(next)

    expect(useUserGalleryStore.getState().mediaConnection.edges.map(edge => edge.node.id))
      .toEqual(['1', '2'])
    expect(useUserGalleryStore.getState().mediaConnection.pageInfo).toEqual(next.pageInfo)
  })

  it('appends media edges and updates page info', () => {
    useUserGalleryStore.setState({ mediaConnection: makeConnection(['1']) })
    const next = makeConnection(['2', '3'])

    useUserGalleryStore.getState().append(next)

    expect(useUserGalleryStore.getState().mediaConnection.edges.map(edge => edge.node.id))
      .toEqual(['1', '2', '3'])
    expect(useUserGalleryStore.getState().mediaConnection.pageInfo).toEqual(next.pageInfo)
  })

  it('updates an existing media node and ignores unknown ids', () => {
    useUserGalleryStore.setState({ mediaConnection: makeConnection(['1', '2']) })
    const updated = { id: '2', title: 'updated' } as unknown as MediaWithTags

    useUserGalleryStore.getState().updateOne(updated)
    expect(useUserGalleryStore.getState().mediaConnection.edges[1].node).toBe(updated)

    const connectionBefore = useUserGalleryStore.getState().mediaConnection
    useUserGalleryStore.getState().updateOne({ id: 'missing' } as unknown as MediaWithTags)
    expect(useUserGalleryStore.getState().mediaConnection).toBe(connectionBefore)
  })

  it('deletes media by id and ignores missing ids', () => {
    useUserGalleryStore.setState({ mediaConnection: makeConnection(['1', '2', '3']) })

    useUserGalleryStore.getState().delete('2')
    expect(useUserGalleryStore.getState().mediaConnection.edges.map(edge => edge.node.id))
      .toEqual(['1', '3'])

    const connectionBefore = useUserGalleryStore.getState().mediaConnection
    useUserGalleryStore.getState().delete('missing')
    expect(useUserGalleryStore.getState().mediaConnection).toBe(connectionBefore)
  })

  it('resets the media connection', () => {
    useUserGalleryStore.setState({ mediaConnection: makeConnection(['1', '2']) })
    const next = makeConnection(['9'])

    useUserGalleryStore.getState().reset(next)

    expect(useUserGalleryStore.getState().mediaConnection).toEqual(next)
  })
})
