import { useTranslations } from 'next-intl'
import { saveAs } from 'file-saver'
import { store } from '../../js/stores'

import type { JSX } from 'react'

export default function DownloadLink (): JSX.Element {
  const t = useTranslations()
  return (
    <button
      type='button'
      className='cursor-pointer px-2 py-0.5 rounded-lg text-xs border-2 bg-white dark:border-ob-dark'
      onClick={saveFile}
    >
      {t('Common.download')}
    </button>
  )
}

const saveFile = (): void => {
  const blob = new Blob([JSON.stringify(store.filters.allGeoJson())], { type: 'text/plain;charset=utf-8' })
  saveAs(blob, 'climbing-data.geojson')
}
