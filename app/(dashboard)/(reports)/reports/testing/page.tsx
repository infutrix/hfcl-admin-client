import TestingReport from "@/components/pages/reports/testing-report"
import { parseDayParam, type PeriodKind } from "@/lib/reports/period"

const KINDS: PeriodKind[] = ["daily", "weekly", "monthly", "yearly", "custom"]

export default async function TestingReportPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string }>
}) {
  const { period, from, to } = await searchParams
  const initialFrom = parseDayParam(from)
  const initialTo = parseDayParam(to)
  // A ?from= (and optional ?to=) range without ?period= opens the custom period.
  const fallbackKind: PeriodKind = initialFrom ? "custom" : "daily"
  const initialKind = KINDS.includes(period as PeriodKind) ? (period as PeriodKind) : fallbackKind
  // key: navigating between ?period= links remounts with the new default.
  return (
    <TestingReport
      key={`${initialKind}|${initialFrom ?? ""}|${initialTo ?? ""}`}
      initialKind={initialKind}
      initialFrom={initialFrom}
      initialTo={initialTo}
    />
  )
}
