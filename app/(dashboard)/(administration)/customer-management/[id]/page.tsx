import { CustomerViewPage } from "@/components/pages/customer-management/view"

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CustomerViewPage customerId={id} />
}
