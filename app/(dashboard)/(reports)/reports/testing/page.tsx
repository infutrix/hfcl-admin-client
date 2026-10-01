import TestingReport from "@/components/pages/reports/testing-report"
import type { PeriodKind } from "@/lib/reports/period"

const KINDS: PeriodKind[] = ["daily", "weekly", "monthly", "yearly", "custom"]

export default async function TestingReportPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period } = await searchParams
  const initialKind = KINDS.includes(period as PeriodKind) ? (period as PeriodKind) : "daily"
  // key: navigating between ?period= links remounts with the new default.
  return <TestingReport key={initialKind} initialKind={initialKind} />
}
