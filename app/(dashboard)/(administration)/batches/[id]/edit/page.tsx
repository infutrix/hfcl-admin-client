import { BatchFormPage } from "@/components/pages/batches/edit"

export default async function EditBatchPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <BatchFormPage batchId={id} />
}
