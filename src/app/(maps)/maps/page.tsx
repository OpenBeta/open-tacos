import { getArea } from '@/js/graphql/getArea'
import { ProfileMenu } from '../components/ProfileMenu'
import { FullScreenMap } from '../components/FullScreenMap'

export const dynamic = 'force-dynamic'

export default async function MapPage ({ searchParams }: { searchParams?: Promise<{ areaId?: string | string[] }> } = {}): Promise<any> {
  const params = await searchParams
  const areaId = typeof params?.areaId === 'string' ? params.areaId : undefined
  const area = areaId != null ? (await getArea(areaId, 'cache-first')).area : null
  return (
    <div className='w-full h-full'>
      <ProfileMenu />
      <FullScreenMap selectedArea={area ?? undefined} />
    </div>
  )
}
