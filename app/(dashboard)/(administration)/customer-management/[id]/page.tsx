import { notFound } from "next/navigation"

export default async function CustomerDetailPage({
  params: _params,
}: {
  params: Promise<{ id: string }>
}) {
  notFound()
}
