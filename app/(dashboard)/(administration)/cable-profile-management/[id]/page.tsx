import { CableProfileViewPage } from "@/components/pages/cable-profile-management/view"

export default async function CableProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CableProfileViewPage profileId={id} />
}
