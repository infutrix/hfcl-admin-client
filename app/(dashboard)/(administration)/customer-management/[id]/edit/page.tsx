import { CustomerFormPage } from "@/components/pages/customer-management/edit"

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CustomerFormPage customerId={id} />
}
