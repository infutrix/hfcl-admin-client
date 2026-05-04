import { PlantFormPage } from "@/components/pages/plant-management/edit"

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PlantFormPage plantId={id} />
}
