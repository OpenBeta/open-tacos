import { getRequestConfig } from 'next-intl/server'
import { getCatalog } from './messages'

export default getRequestConfig(async ({ requestLocale }) => ({
  ...getCatalog(await requestLocale),
  timeZone: 'UTC'
}))
