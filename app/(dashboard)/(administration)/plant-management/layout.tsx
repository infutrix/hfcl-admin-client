import { PlantProvider } from "@/lib/context/plant.context"

export default function PlantManagementLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PlantProvider>{children}</PlantProvider>
}
