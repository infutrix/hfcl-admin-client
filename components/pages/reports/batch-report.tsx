"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon, EyeIcon, Loader2Icon, SearchIcon, XIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Input } from "@/components/ui/input"
import { LoadingState } from "@/components/ui/loading-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useBatchReport } from "@/lib/hooks/use-reports"
import { downloadExcel } from "@/lib/reports/excel"
import { VerificationBadge } from "@/components/pages/reports/verification"
import { DeleteBatchReportButton } from "@/components/pages/reports/delete-batch-report"
import { fmtAgo, fmtDateTime, fmtNumber, fmtPct, SESSION_STATUS_LABEL } from "@/lib/reports/format"
import { cn } from "@/lib/utils"
import {
  CountChip,
  ExportButton,
  PrintButton,
  KpiGrid,
  KpiTile,
  ProgressBar,
  ReportHeader,
  ScopeFilters,
  SessionStatusBadge,
  type ScopeValue,
} from "./shared"

const PAGE_SIZE = 10
const STATUS_FILTERS: { value: number | undefined; label: string }[] = [
  { value: undefined, label: "All" },
  { value: 1, label: "In progress" },
  { value: 2, label: "Completed" },
  { value: 0, label: "Pending" },
]

function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(t)
  }, [value, delay])
  return debounced
}

export default function BatchReport({
  initialStatus,
  initialFrom = "",
  initialTo = "",
}: {
  /** Session status code (0 pending, 1 in progress, 2 completed), e.g. from `?status=`. */
  initialStatus?: number
  initialFrom?: string
  initialTo?: string
} = {}) {
  const [scope, setScope] = useState<ScopeValue>({})
  const [searchInput, setSearchInput] = useState("")
  const [status, setStatus] = useState<number | undefined>(initialStatus)
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [page, setPage] = useState(1)
  const search = useDebounced(searchInput.trim())

  // Any filter change returns to the first page.
  function withPageReset<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value)
      setPage(1)
    }
  }

  const { data, isLoading, isError, error, refetch, isFetching } = useBatchReport({
    plant_id: scope.plantId,
    search: search || undefined,
    status,
    from: from || undefined,
    to: to || undefined,
    page,
    page_size: PAGE_SIZE,
  })

  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  function exportPage() {
    if (!data) return
    return downloadExcel(
      `batch-report_page-${data.page}`,
      [
        "Session ID",
        "Batch",
        "Cable profile",
        "Customer",
        "Plant",
        "Operator",
        "SFG stage",
        "Status",
        "Total fibers",
        "Tested fibers",
        "In range fibers",
        "Out of range fibers",
        "Pending fibers",
        "In-range rate %",
        "Out-of-range wavelengths",
        "Last test",
        "Verified by",
        "Verified at",
      ],
      data.items.map((s) => [
        s.id,
        s.batch_name,
        s.cable_profile_name,
        s.customer_name,
        s.plant_name,
        s.operator_name,
        s.sfg_stage_name,
        SESSION_STATUS_LABEL[s.status],
        s.stats.total_fibers,
        s.stats.tested_fibers,
        s.stats.pass_fibers,
        s.stats.fail_fibers,
        s.stats.pending_fibers,
        s.stats.pass_rate,
        s.stats.failing_wavelengths.map((w) => `${w.wavelength_nm}nm x${w.fibers}`).join("; "),
        fmtDateTime(s.last_test_at),
        s.verified_by_name,
        s.verified_at ? fmtDateTime(s.verified_at) : null,
      ]),
      { sheetName: "Batch report", title: `Batch-wise Testing Report (page ${data.page})` }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <ReportHeader
        title="Batch-wise Testing Report"
        description="Each batch session's latest fiber readings against its cable profile limits — green in range, red out of range"
        actions={
          <>
            {isFetching && !isLoading && <Loader2Icon className="size-4 animate-spin text-muted-foreground" />}
            <ExportButton onClick={exportPage} disabled={!data?.items.length} />
            <PrintButton disabled={!data} />
          </>
        }
      />

      {data && (
        <KpiGrid>
          <KpiTile label="Batch sessions" value={fmtNumber(data.total)} hint="matching filters" />
          <KpiTile label="In progress" value={fmtNumber(data.status_counts.in_progress)} />
          <KpiTile label="Completed" value={fmtNumber(data.status_counts.completed)} />
          <KpiTile label="Pending" value={fmtNumber(data.status_counts.pending)} />
        </KpiGrid>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card p-3">
        <div className="relative w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search batch no., profile, customer..."
            value={searchInput}
            onChange={(e) => withPageReset(setSearchInput)(e.target.value)}
            className="h-8 pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border/60 p-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.label}
              onClick={() => withPageReset(setStatus)(f.value)}
              className={cn(
                "rounded-full px-3 py-1 text-sm font-medium transition-colors",
                status === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Input type="date" aria-label="Active from" className="h-8 w-40" value={from} onChange={(e) => withPageReset(setFrom)(e.target.value)} />
          <span className="px-1 text-sm text-muted-foreground">to</span>
          <Input type="date" aria-label="Active to" className="h-8 w-40" value={to} onChange={(e) => withPageReset(setTo)(e.target.value)} />
          {(from || to) && (
            <Button variant="ghost" size="icon-sm" aria-label="Clear dates" onClick={() => (setFrom(""), withPageReset(setTo)(""))}>
              <XIcon />
            </Button>
          )}
        </div>
        <ScopeFilters value={scope} onChange={withPageReset(setScope)} />
      </div>

      {isLoading ? (
        <LoadingState title="Loading batch report" description="Evaluating fiber readings..." />
      ) : isError || !data ? (
        <ErrorState description={getErrorMessage(error, "We couldn't load the batch report.")} onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead>Batch / Drum No.</TableHead>
                  <TableHead>Cable profile</TableHead>
                  <TableHead>Customer / plant</TableHead>
                  <TableHead>Operator</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="min-w-36">Progress</TableHead>
                  <TableHead>Fibers in / out of range</TableHead>
                  <TableHead>Out-of-range wavelengths</TableHead>
                  <TableHead>Last test</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">
                      No batch sessions match these filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Link href={`/reports/batches/${s.id}`} className="font-medium hover:underline">
                          {s.batch_name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <p>{s.cable_profile_name ?? "–"}</p>
                        <p className="text-xs text-muted-foreground">{s.sfg_stage_name ?? ""}</p>
                      </TableCell>
                      <TableCell>
                        <p>{s.customer_name ?? "–"}</p>
                        <p className="text-xs text-muted-foreground">{s.plant_name ?? ""}</p>
                      </TableCell>
                      <TableCell>{s.operator_name ?? "–"}</TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <SessionStatusBadge status={s.status} />
                          <VerificationBadge verifiedBy={s.verified_by_name} verifiedAt={s.verified_at} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <ProgressBar value={s.stats.progress_pct} />
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          {fmtNumber(s.stats.tested_fibers)} / {fmtNumber(s.stats.total_fibers)} tested
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <CountChip kind="pass" value={s.stats.pass_fibers} title="Fibers with all wavelengths in range" />
                          <CountChip kind="fail" value={s.stats.fail_fibers} title="Fibers with a wavelength out of range" />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{fmtPct(s.stats.pass_rate)} in range</p>
                      </TableCell>
                      <TableCell>
                        {s.stats.failing_wavelengths.length === 0 ? (
                          <span className="text-xs text-muted-foreground">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {s.stats.failing_wavelengths.map((w) => (
                              <Badge
                                key={w.wavelength_nm}
                                variant="outline"
                                className="border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400"
                              >
                                {w.wavelength_nm} nm × {w.fibers}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs" title={fmtDateTime(s.last_test_at)}>
                        <p>{fmtAgo(s.last_test_at)}</p>
                        <p className="text-muted-foreground">{fmtNumber(s.tests)} tests</p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon-sm" asChild aria-label="View fiber grid">
                            <Link href={`/reports/batches/${s.id}`}>
                              <EyeIcon />
                            </Link>
                          </Button>
                          <DeleteBatchReportButton
                            sessionId={s.id}
                            batchName={s.batch_name}
                            variant="icon"
                            // The last row of a later page: step back so the table is not left empty.
                            onDeleted={() => data.items.length === 1 && setPage((p) => Math.max(1, p - 1))}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {data.total > 0 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Showing {(data.page - 1) * data.page_size + 1}-{Math.min(data.page * data.page_size, data.total)} of{" "}
                {fmtNumber(data.total)} sessions
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeftIcon />
                </Button>
                <span className="px-3">
                  Page {page} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next page"
                  disabled={page >= pageCount}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
