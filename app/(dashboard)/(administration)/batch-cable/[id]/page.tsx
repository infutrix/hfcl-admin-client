import { BatchCableViewPage } from "../../../../../components/pages/batch-cable/view"

export default async function BatchCableDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <BatchCableViewPage profileId={id} />
}
