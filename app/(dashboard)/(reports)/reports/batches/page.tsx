import BatchReport from "@/components/pages/reports/batch-report"
import { parseSessionStatusParam } from "@/lib/reports/format"
import { parseDayParam } from "@/lib/reports/period"

export default async function BatchReportPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; from?: string; to?: string }>
}) {
  const params = await searchParams
  const status = parseSessionStatusParam(params.status)
  const from = parseDayParam(params.from)
  const to = parseDayParam(params.to)
  // key: following another dashboard link with different filters remounts with the new defaults.
  return (
    <BatchReport
      key={`${status ?? "all"}|${from ?? ""}|${to ?? ""}`}
      initialStatus={status}
      initialFrom={from}
      initialTo={to}
    />
  )
}
