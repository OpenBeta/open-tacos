import { redirect } from 'next/navigation'

export default async function AreaMapPage ({ params }: { params: Promise<{ id: string }> }): Promise<never> {
  const { id } = await params
  redirect(`/maps?areaId=${encodeURIComponent(id)}`)
}
