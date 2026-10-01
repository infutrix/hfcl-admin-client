import BatchCable from "@/components/pages/batch-cable"
import { SectionCards } from "@/components/section-cards"
import { TodayTestingOverview } from "@/components/pages/reports/today-overview"

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <SectionCards />
      <TodayTestingOverview />
      <BatchCable isDashboard />
    </div>
  )
}
