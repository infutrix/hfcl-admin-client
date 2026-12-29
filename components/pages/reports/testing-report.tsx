"use client"

import { useState } from "react"
import { Loader2Icon } from "lucide-react"

import { ErrorState } from "@/components/ui/error-state"
import { EmptyState } from "@/components/ui/empty-state"
import { LoadingState } from "@/components/ui/loading-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useTestingReport } from "@/lib/hooks/use-reports"
import { downloadExcel } from "@/lib/reports/excel"
import { fmtDateTime, fmtLimit, fmtNumber, fmtPct } from "@/lib/reports/format"
import { bucketTitle, defaultPeriod, resolvePeriod, type PeriodKind, type PeriodState } from "@/lib/reports/period"
import type { TestingReport as TestingReportData } from "@/lib/schema/reports.schema"
import { HourOfDayChart, TestingTrendChart } from "./charts"
import {
  ChartCard,
  CountChip,
  ExportButton,
  PrintButton,
  KpiGrid,
  KpiTile,
  PassRateBar,
  PeriodFilter,
  ReportHeader,
  ScopeFilters,
  type ScopeValue,
} from "./shared"

const GRANULARITY_NOUN = { hour: "hour", day: "day", week: "week", month: "month" } as const

export function TestingSummaryTiles({ data }: { data: TestingReportData }) {
  const s = data.summary
  const p = data.previous
  return (
    <KpiGrid>
      <KpiTile label="Tests performed" value={fmtNumber(s.tests)} current={s.tests} previous={p.tests} />
      <KpiTile
        label="Fibers tested"
        value={fmtNumber(s.fibers)}
        current={s.fibers}
        previous={p.fibers}
        hint={<span>{fmtNumber(s.sessions)} sessions</span>}
      />
      <KpiTile
        label="In range"
        tone="pass"
        value={fmtNumber(s.pass)}
        hint={<span>{fmtPct(s.pass_rate)} pass rate</span>}
      />
      <KpiTile
        label="Out of range"
        tone="fail"
        value={fmtNumber(s.fail)}
        current={s.fail}
        previous={p.fail}
        higherIsBetter={false}
      />
      <KpiTile
        label="Retests"
        value={fmtNumber(s.retests)}
        hint={<span>{fmtPct(s.retest_rate)} of tests</span>}
        current={s.retests}
        previous={p.retests}
        higherIsBetter={false}
      />
      <KpiTile label="First-pass yield" value={fmtPct(s.first_pass_yield)} hint="first attempts in range" />
      <KpiTile
        label="Tests / active hour"
        value={s.tests_per_hour ?? "–"}
        current={s.tests_per_hour}
        previous={p.tests_per_hour}
        hint={<span>{fmtNumber(s.active_hours)} active hrs</span>}
      />
      <KpiTile
        label="Employees testing"
        value={fmtNumber(s.employees)}
        hint={<span>{fmtNumber(data.summary.sessions_completed)} sessions completed</span>}
      />
    </KpiGrid>
  )
}

export function WavelengthTable({ rows }: { rows: TestingReportData["by_wavelength"] }) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No wavelength readings in this period.</p>
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead>Wavelength</TableHead>
            <TableHead>Limit</TableHead>
            <TableHead className="text-right">Readings</TableHead>
            <TableHead>In / out of range</TableHead>
            <TableHead>In-range rate</TableHead>
            <TableHead className="text-right">Avg</TableHead>
            <TableHead className="text-right">Min</TableHead>
            <TableHead className="text-right">Max</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((w) => (
            <TableRow key={w.wavelength_nm}>
              <TableCell className="font-medium">{w.wavelength_nm} nm</TableCell>
              <TableCell className="text-xs text-muted-foreground">{fmtLimit(w.min_limit, w.max_limit)}</TableCell>
              <TableCell className="text-right tabular-nums">{fmtNumber(w.readings)}</TableCell>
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
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function BreakdownTable({
  title,
  rows,
}: {
  title: string
  rows: { key: string; name: string; tests: number; pass: number; fail: number; retests: number; sessions: number }[]
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead>{title}</TableHead>
            <TableHead className="text-right">Tests</TableHead>
            <TableHead className="text-right">Sessions</TableHead>
            <TableHead>In / out of range</TableHead>
            <TableHead>In-range rate</TableHead>
            <TableHead className="text-right">Retests</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-16 text-center text-muted-foreground">
                No tests in this period.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r) => (
              <TableRow key={r.key}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNumber(r.tests)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNumber(r.sessions)}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <CountChip kind="pass" value={r.pass} title="In range" />
                    <CountChip kind="fail" value={r.fail} title="Out of range" />
                  </div>
                </TableCell>
                <TableCell>
                  <PassRateBar pass={r.pass} fail={r.fail} />
                </TableCell>
                <TableCell className="text-right tabular-nums">{fmtNumber(r.retests)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}

export default function TestingReport({
  initialKind = "daily",
  initialFrom,
  initialTo,
}: {
  initialKind?: PeriodKind
  /** Custom range start/end (`YYYY-MM-DD`), used when `initialKind` is "custom". */
  initialFrom?: string
  initialTo?: string
}) {
  const [period, setPeriod] = useState<PeriodState>(() => {
    const base = defaultPeriod(initialKind)
    return {
      ...base,
      customFrom: initialFrom ?? base.customFrom,
      customTo: initialTo ?? initialFrom ?? base.customTo,
    }
  })
  const [scope, setScope] = useState<ScopeValue>({})
  const resolved = resolvePeriod(period)

  const { data, isLoading, isError, error, refetch, isFetching } = useTestingReport({
    from: resolved.from,
    to: resolved.to,
    granularity: resolved.granularity,
    plant_id: scope.plantId,
    operator_id: scope.employeeId,
    cable_profile_id: scope.cableProfileId,
  })

  function exportTrend() {
    if (!data) return
    return downloadExcel(
      `testing-report_${data.range.from}_${data.range.to}`,
      ["Period", "Tests", "Fibers", "In range", "Out of range", "No limit", "No reading", "Retests", "In-range rate %"],
      data.trend.map((t) => [
        bucketTitle(t.bucket, data.range.granularity),
        t.tests,
        t.fibers,
        t.pass,
        t.fail,
        t.no_limit,
        t.no_reading,
        t.retests,
        t.pass_rate,
      ]),
      { sheetName: "Testing report", title: `Testing Report: ${data.range.from} to ${data.range.to}` }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <ReportHeader
        title="Testing Report"
        description="Fiber tests performed in the selected period, judged against each cable profile's attenuation limits"
        actions={
          <>
            {isFetching && !isLoading && <Loader2Icon className="size-4 animate-spin text-muted-foreground" />}
            <ExportButton onClick={exportTrend} disabled={!data} />
            <PrintButton disabled={!data} />
          </>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-3">
        <PeriodFilter value={period} onChange={setPeriod} />
        <ScopeFilters value={scope} onChange={setScope} show={{ plant: true, employee: true, cableProfile: true }} />
      </div>

      {isLoading ? (
        <LoadingState title="Loading testing report" description="Aggregating test results..." />
      ) : isError || !data ? (
        <ErrorState description={getErrorMessage(error, "We couldn't load the testing report.")} onRetry={() => void refetch()} />
      ) : (
        <>
          <TestingSummaryTiles data={data} />

          {data.summary.tests === 0 ? (
            <EmptyState title="No tests in this period" description="Pick another period or clear the filters." />
          ) : (
            <>
              <ChartCard
                title="Tests over time"
                description={`Tests per ${GRANULARITY_NOUN[data.range.granularity]}, split by result · last test ${fmtDateTime(data.summary.last_test_at)}`}
              >
                <TestingTrendChart data={data.trend} granularity={data.range.granularity} />
              </ChartCard>

              <ChartCard
                title="Wavelength quality"
                description="Every reading compared with the cable profile's min / max attenuation for that wavelength"
              >
                <WavelengthTable rows={data.by_wavelength} />
              </ChartCard>

              <ChartCard title="Peak testing hours" description="Tests by hour of day across the period">
                <HourOfDayChart data={data.by_hour_of_day} />
              </ChartCard>

              <div className="grid gap-5 2xl:grid-cols-2">
                <ChartCard title="By plant">
                  <BreakdownTable
                    title="Plant"
                    rows={data.by_plant.map((p) => ({ key: String(p.plant_id), name: p.plant_name, ...p }))}
                  />
                </ChartCard>
                <ChartCard title="By cable profile" description="Top 15 profiles by test volume">
                  <BreakdownTable
                    title="Cable profile"
                    rows={data.by_cable_profile.map((p) => ({ key: String(p.cable_profile_id), name: p.cable_profile_name, ...p }))}
                  />
                </ChartCard>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
