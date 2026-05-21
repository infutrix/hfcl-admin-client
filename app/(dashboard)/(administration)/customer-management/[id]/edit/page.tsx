import { notFound } from "next/navigation"

export default async function EditCustomerPage({
  params: _params,
}: {
  params: Promise<{ id: string }>
}) {
  notFound()
}
