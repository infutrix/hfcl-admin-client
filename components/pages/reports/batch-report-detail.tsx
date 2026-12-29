"use client"

import { useMemo, useState } from "react"
import { flushSync } from "react-dom"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, ImagesIcon, SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Input } from "@/components/ui/input"
import { LoadingState } from "@/components/ui/loading-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useBatchSessionReport } from "@/lib/hooks/use-reports"
import { buildTestReport, testReportFilename } from "@/lib/reports/test-report"
import { downloadTestReportExcel } from "@/lib/reports/test-report-excel"
import { fmtDateTime, fmtLimit, fmtNumber, fmtPct } from "@/lib/reports/format"
import type { BatchSessionReport, ReadingStatus } from "@/lib/schema/reports.schema"
import { cn } from "@/lib/utils"
import { FiberTestHistoryDialog } from "./fiber-test-history"
import { TestReportSheet } from "./test-report-sheet"
import { VerificationBadge, VerifyBatchButton } from "@/components/pages/reports/verification"
import { DeleteBatchReportButton } from "@/components/pages/reports/delete-batch-report"
import {
  ChartCard,
  ColorLegend,
  CountChip,
  ExportButton,
  KpiGrid,
  KpiTile,
  PassRateBar,
  PrintButton,
  READING_CELL_CLASS,
  ResultBadge,
  SessionStatusBadge,
} from "./shared"

const ROWS_PER_PAGE = 100

type RowFilter = "all" | "fail" | "pass" | "untested"
const ROW_FILTERS: { value: RowFilter; label: string }[] = [
  { value: "all", label: "All fibers" },
  { value: "fail", label: "Out of range" },
  { value: "pass", label: "In range" },
  { value: "untested", label: "Not tested" },
]

const STATUS_TEXT: Record<ReadingStatus, string> = {
  in_range: "In range",
  out_of_range: "Out of range",
  no_limit: "No limit configured",
  not_tested: "Not tested",
}

function ReadingCell({
  value,
  status,
  limit,
}: {
  value: number | null
  status: ReadingStatus
  limit?: { min: number | null; max: number | null; unit: string }
}) {
  // Direction marker so an out-of-range cell is readable without colour.
  const marker =
    status === "out_of_range" && value !== null && limit
      ? limit.max !== null && value > limit.max
        ? " ▲"
        : " ▼"
      : ""
  const title = `${STATUS_TEXT[status]}${limit ? ` · limit ${fmtLimit(limit.min, limit.max, limit.unit)}` : ""}`
  return (
    <TableCell className="p-1 text-center">
      <span
        title={title}
        className={cn("inline-block min-w-16 rounded px-2 py-1 font-mono text-xs tabular-nums", READING_CELL_CLASS[status])}
      >
        {value === null ? "—" : `${value}${marker}`}
      </span>
    </TableCell>
  )
}

function SessionInfo({ session }: { session: BatchSessionReport["session"] }) {
  const items: [string, string | null][] = [
    ["Fiber type", session.fiber_type],
    ["Cable profile", session.cable_profile_name],
    ["Cable type", session.cable_type_name],
    ["SFG stage", session.sfg_stage_name],
    ["Customer", session.customer_name],
    ["Plant", session.plant_name],
    ["Operator", session.operator_name],
    ["OTDR device", session.otdr_device_name],
    ["OTDR length", session.otdr_length_km !== null ? `${session.otdr_length_km} km` : null],
    ["Created", fmtDateTime(session.created_at)],
    ["Verified by", session.verified_by_name ? `${session.verified_by_name} · ${fmtDateTime(session.verified_at)}` : "Not verified"],
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl border border-border/60 bg-card p-4 text-sm md:grid-cols-4 xl:grid-cols-6">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="font-medium">{value ?? "–"}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function BatchReportDetail({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const { data, isLoading, isError, error, refetch } = useBatchSessionReport(sessionId)
  const [filter, setFilter] = useState<RowFilter>("all")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [historyFiberId, setHistoryFiberId] = useState<number | null>(null)
  // The print layout is only mounted while the print dialog is open.
  const [printing, setPrinting] = useState(false)

  const report = useMemo(() => (data ? buildTestReport(data) : null), [data])
  const limitsByNm = useMemo(() => new Map((data?.limits ?? []).map((l) => [l.wavelength_nm, l])), [data])

  const filteredRows = useMemo(() => {
    if (!data) return []
    const q = search.trim().toLowerCase()
    return data.rows.filter((r) => {
      if (filter === "fail" && r.result !== "FAIL") return false
      if (filter === "pass" && r.result !== "PASS") return false
      if (filter === "untested" && r.result !== null) return false
      if (!q) return true
      return String(r.fiber_number) === q || r.attributes.some((a) => a.toLowerCase().includes(q))
    })
  }, [data, filter, search])

  if (isLoading) return <LoadingState title="Loading batch session" description="Evaluating every fiber reading..." />
  if (isError || !data) {
    return <ErrorState description={getErrorMessage(error, "We couldn't load this batch session.")} onRetry={() => void refetch()} />
  }

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / ROWS_PER_PAGE))
  const currentPage = Math.min(page, pageCount)
  const pageRows = filteredRows.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE)
  const s = data.summary
  const filterCounts: Record<RowFilter, number> = {
    all: data.rows.length,
    fail: s.fail_fibers,
    pass: s.pass_fibers,
    untested: s.pending_fibers,
  }

  /** Sheet 1 is the Final Sheathing Test Report; sheet 2 keeps the per-fiber detail. */
  function exportReport() {
    if (!data || !report) return
    return downloadTestReportExcel(report, testReportFilename(data), [
      {
        options: { sheetName: "Fiber results", title: `${data.session.batch_name}: fiber results` },
        headers: [
          "Fiber no",
          ...data.attribute_labels,
          ...data.limits.flatMap((l) => [`${l.wavelength_nm}nm`, `${l.wavelength_nm}nm status`]),
          "Test count",
          "Result",
          "Last tested",
        ],
        rows: data.rows.map((r) => [
          r.fiber_number,
          ...r.attributes,
          ...r.readings.flatMap((x) => [x.value, STATUS_TEXT[x.status]]),
          r.testing_counter,
          r.result === "PASS" ? "In range" : r.result === "FAIL" ? "Out of range" : r.result === "NO_LIMIT" ? "No limit" : "Not tested",
          fmtDateTime(r.last_tested_at),
        ]),
      },
    ])
  }

  function printReport() {
    window.addEventListener("afterprint", () => setPrinting(false), { once: true })
    flushSync(() => setPrinting(true))
    window.print()
  }

  return (
    <>
      {printing && report && <TestReportSheet report={report} className="hidden print:block" />}
      <div className="flex flex-col gap-5 print:hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Button variant="outline" size="icon-sm" asChild aria-label="Back to batch report">
              <Link href="/reports/batches">
                <ArrowLeftIcon />
              </Link>
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[1.625rem] leading-tight font-semibold">{data.session.batch_name}</h1>
                <SessionStatusBadge status={data.session.status} />
                <VerificationBadge verifiedBy={data.session.verified_by_name} verifiedAt={data.session.verified_at} />
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Fiber-by-wavelength results for session #{data.session.id}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <VerifyBatchButton
              sessionId={data.session.id}
              batchName={data.session.batch_name}
              verified={!!data.session.verified_by_name}
              warnings={[
                ...(s.pending_fibers > 0 ? [`${fmtNumber(s.pending_fibers)} fibers have not been tested yet.`] : []),
                ...(s.fail_fibers > 0 ? [`${fmtNumber(s.fail_fibers)} fibers are out of range.`] : []),
                ...(data.physical_params ? [] : ["Physical parameters have not been recorded."]),
              ]}
            />
            <ExportButton onClick={exportReport} disabled={data.rows.length === 0} />
            <PrintButton onClick={printReport} disabled={data.rows.length === 0} />
            <DeleteBatchReportButton
              sessionId={data.session.id}
              batchName={data.session.batch_name}
              // Replace, so Back does not return to the deleted report.
              onDeleted={() => router.replace("/reports/batches")}
            />
          </div>
        </div>

        <SessionInfo session={data.session} />

        <KpiGrid className="xl:grid-cols-6">
          <KpiTile label="Total fibers" value={fmtNumber(s.total_fibers)} />
          <KpiTile label="Tested" value={fmtNumber(s.tested_fibers)} hint={`${fmtPct(s.progress_pct)} complete`} />
          <KpiTile label="In range" tone="pass" value={fmtNumber(s.pass_fibers)} hint={`${fmtPct(s.pass_rate)} of judged fibers`} />
          <KpiTile label="Out of range" tone="fail" value={fmtNumber(s.fail_fibers)} hint={`${fmtNumber(s.out_of_range_readings)} readings`} />
          <KpiTile label="Pending" value={fmtNumber(s.pending_fibers)} />
          <KpiTile label="Retested fibers" value={fmtNumber(s.retested_fibers)} />
        </KpiGrid>

        <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
          <ChartCard title="Wavelengths" description="Current readings against this profile's attenuation limits">
            <div className="overflow-x-auto rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead>Wavelength</TableHead>
                    <TableHead>Limit</TableHead>
                    <TableHead>In / out of range</TableHead>
                    <TableHead>In-range rate</TableHead>
                    <TableHead className="text-right">Avg</TableHead>
                    <TableHead className="text-right">Min</TableHead>
                    <TableHead className="text-right">Max</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.by_wavelength.map((w) => {
                    const limit = limitsByNm.get(w.wavelength_nm)
                    return (
                      <TableRow key={w.wavelength_nm}>
                        <TableCell className="font-medium">{w.wavelength_nm} nm</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {limit ? fmtLimit(limit.min, limit.max, limit.unit) : "No limit"}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <CountChip kind="pass" value={w.in_range} title="In range" />
                            <CountChip kind="fail" value={w.out_of_range} title="Out of range" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <PassRateBar pass={w.in_range} fail={w.out_of_range} />
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">{w.avg_value ?? "–"}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{w.min_value ?? "–"}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{w.max_value ?? "–"}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </ChartCard>

          <ChartCard title="Tested by" description="From the test log">
            {data.testers.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No tests recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {data.testers.map((t) => (
                  <li key={String(t.user_id)} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="text-sm font-medium">{t.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {fmtNumber(t.tests)} tests · last {fmtDateTime(t.last_test_at)}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <CountChip kind="pass" value={t.pass} title="In range" />
                      <CountChip kind="fail" value={t.fail} title="Out of range" />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>

        <ChartCard title="Fiber results" description="Latest reading per fiber and wavelength" action={<ColorLegend />}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-border/60 p-1">
              {ROW_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => (setFilter(f.value), setPage(1))}
                  className={cn(
                    "rounded-full px-3 py-1 text-sm font-medium transition-colors",
                    filter === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label} <span className="opacity-70">({fmtNumber(filterCounts[f.value])})</span>
                </button>
              ))}
            </div>
            <div className="relative w-64">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Fiber no. or colour..."
                value={search}
                onChange={(e) => (setSearch(e.target.value), setPage(1))}
                className="h-8 pl-9"
              />
            </div>
          </div>

          <div className="max-h-[640px] overflow-auto rounded-lg border border-border/60">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead>Fiber</TableHead>
                  {data.attribute_labels.map((label) => (
                    <TableHead key={label}>{label}</TableHead>
                  ))}
                  {data.limits.map((l) => (
                    <TableHead key={l.wavelength_nm} className="text-center">
                      <span className="block">{l.wavelength_nm} nm</span>
                      <span className="block text-[10px] font-normal text-muted-foreground">{fmtLimit(l.min, l.max, "")}</span>
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Tests</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Last tested</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Photos and AI responses</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={data.attribute_labels.length + data.limits.length + 5} className="h-24 text-center text-muted-foreground">
                      No fibers match.
                    </TableCell>
                  </TableRow>
                ) : (
                  pageRows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs font-medium">{r.fiber_number}</TableCell>
                      {r.attributes.map((a, i) => (
                        <TableCell key={i} className="text-xs">
                          {a || "–"}
                        </TableCell>
                      ))}
                      {r.readings.map((x) => (
                        <ReadingCell key={x.wavelength_nm} value={x.value} status={x.status} limit={limitsByNm.get(x.wavelength_nm)} />
                      ))}
                      <TableCell className="text-right tabular-nums">{r.testing_counter}</TableCell>
                      <TableCell>
                        <ResultBadge result={r.result} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{fmtDateTime(r.last_tested_at)}</TableCell>
                      <TableCell className="p-1">
                        {r.testing_counter > 0 && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Photos and AI responses"
                            aria-label={`Photos and AI responses for fiber ${r.fiber_number}`}
                            onClick={() => setHistoryFiberId(r.id)}
                          >
                            <ImagesIcon />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {filteredRows.length > ROWS_PER_PAGE && (
            <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Fibers {(currentPage - 1) * ROWS_PER_PAGE + 1}–{Math.min(currentPage * ROWS_PER_PAGE, filteredRows.length)} of{" "}
                {fmtNumber(filteredRows.length)}
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                  <ChevronLeftIcon />
                </Button>
                <span className="px-3">
                  Page {currentPage} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next page"
                  disabled={currentPage >= pageCount}
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          )}
        </ChartCard>

        <FiberTestHistoryDialog fiberId={historyFiberId} onClose={() => setHistoryFiberId(null)} />
      </div>
    </>
  )
}
