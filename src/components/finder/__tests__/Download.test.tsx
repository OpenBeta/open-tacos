import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { saveAs } from 'file-saver'
import { store } from '../../../js/stores'
import DownloadLink from '../Download'

jest.mock('file-saver', () => ({
  saveAs: jest.fn()
}))

jest.mock('../../../js/stores', () => ({
  store: {
    filters: {
      allGeoJson: jest.fn(() => ({ type: 'FeatureCollection', features: [{ id: 'crag-1' }] }))
    }
  }
}))

const mockedSaveAs = saveAs as jest.Mock
const mockedStore = store as unknown as {
  filters: { allGeoJson: jest.Mock }
}

describe('DownloadLink', () => {
  it('downloads the current crag geojson as a file', () => {
    render(<DownloadLink />)

    fireEvent.click(screen.getByRole('button', { name: 'Download' }))

    expect(mockedStore.filters.allGeoJson).toHaveBeenCalled()
    expect(mockedSaveAs).toHaveBeenCalledWith(expect.any(Blob), 'climbing-data.geojson')
  })
})
