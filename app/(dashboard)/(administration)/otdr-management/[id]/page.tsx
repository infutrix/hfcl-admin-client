import { OtdrViewPage } from "@/components/pages/otdr-management/view"

export default async function OtdrDeviceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <OtdrViewPage deviceId={id} />
}
