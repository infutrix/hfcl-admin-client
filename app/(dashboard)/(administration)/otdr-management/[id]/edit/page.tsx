import { OtdrFormPage } from "@/components/pages/otdr-management/edit"

export default async function EditOtdrDevicePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <OtdrFormPage deviceId={id} />
}
