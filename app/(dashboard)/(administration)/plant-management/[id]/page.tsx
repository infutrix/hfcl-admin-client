import { PlantViewPage } from "@/components/pages/plant-management/view"

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PlantViewPage plantId={id} />
}
