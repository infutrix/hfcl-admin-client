import { CableProfileFormPage } from "@/components/pages/cable-profile-management/edit"

export default async function EditCableProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CableProfileFormPage profileId={id} />
}
