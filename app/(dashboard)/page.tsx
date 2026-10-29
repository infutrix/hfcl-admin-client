import BatchCable from "@/components/pages/batch-cable"
import { SectionCards } from "@/components/section-cards"
import { TodayTestingOverview } from "@/components/pages/reports/today-overview"
import { LimitSummaryOverview } from "@/components/pages/reports/limit-summary"

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <SectionCards />
      <TodayTestingOverview />
      <LimitSummaryOverview />
      <BatchCable isDashboard />
    </div>
  )
}
