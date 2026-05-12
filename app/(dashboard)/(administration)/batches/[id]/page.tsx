import { BatchViewPage } from "@/components/pages/batches/view"

export default async function BatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <BatchViewPage batchId={id} />
}
