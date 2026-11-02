"use client"

import { useState } from "react"
import { ChevronRightIcon, Loader2Icon } from "lucide-react"

import { ErrorState } from "@/components/ui/error-state"
import { EmptyState } from "@/components/ui/empty-state"
import { LoadingState } from "@/components/ui/loading-state"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useEmployeeReport, useTestingReport } from "@/lib/hooks/use-reports"
import { downloadExcel } from "@/lib/reports/excel"
import { fmtDateTime, fmtNumber, fmtPct } from "@/lib/reports/format"
import { defaultPeriod, resolvePeriod, type PeriodState, type ResolvedPeriod } from "@/lib/reports/period"
import type { EmployeeStat } from "@/lib/schema/reports.schema"
import { EmployeeTrendChart, TestingTrendChart } from "./charts"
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
import { WavelengthTable } from "./testing-report"

function EmployeeDetailSheet({
  employee,
  period,
  plantId,
  onClose,
}: {
  employee: EmployeeStat | null
  period: ResolvedPeriod
  plantId?: number
  onClose: () => void
}) {
  const { data, isLoading, isError, error } = useTestingReport(
    {
      from: period.from,
      to: period.to,
      granularity: period.granularity,
      plant_id: plantId,
      operator_id: employee?.user_id ?? undefined,
    },
    { enabled: !!employee?.user_id }
  )

  return (
    <Sheet open={!!employee} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl data-[side=right]:sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{employee?.name}</SheetTitle>
          <SheetDescription>
            {employee?.plant_name ?? "No plant"} · {period.label}
          </SheetDescription>
        </SheetHeader>
        {employee && (
          <div className="flex flex-col gap-4 px-4 pb-6">
            <KpiGrid>
              <KpiTile label="Tests" value={fmtNumber(employee.tests)} />
              <KpiTile label="In range" tone="pass" value={fmtNumber(employee.pass)} hint={fmtPct(employee.pass_rate)} />
              <KpiTile label="Out of range" tone="fail" value={fmtNumber(employee.fail)} />
              <KpiTile label="Retests" value={fmtNumber(employee.retests)} hint={`${fmtPct(employee.retest_rate)} of tests`} />
            </KpiGrid>
            {!employee.user_id ? (
              <p className="text-sm text-muted-foreground">These tests were not linked to a user account.</p>
            ) : isLoading ? (
              <LoadingState title="Loading employee trend" withSkeleton={false} />
            ) : isError || !data ? (
              <ErrorState description={getErrorMessage(error, "Couldn't load this employee's trend.")} />
            ) : (
              <>
                <ChartCard title="Tests over time">
                  <TestingTrendChart data={data.trend} granularity={data.range.granularity} className="h-60" />
                </ChartCard>
                <ChartCard title="Wavelength quality">
                  <WavelengthTable rows={data.by_wavelength} />
                </ChartCard>
              </>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

export default function EmployeeReport() {
  const [period, setPeriod] = useState<PeriodState>(() => defaultPeriod("daily"))
  const [scope, setScope] = useState<ScopeValue>({})
  const [selected, setSelected] = useState<EmployeeStat | null>(null)
  const resolved = resolvePeriod(period)

  const { data, isLoading, isError, error, refetch, isFetching } = useEmployeeReport({
    from: resolved.from,
    to: resolved.to,
    granularity: resolved.granularity,
    plant_id: scope.plantId,
  })

  function exportEmployees() {
    if (!data) return
    return downloadExcel(
      `employee-report_${data.range.from}_${data.range.to}`,
      [
        "Employee",
        "Email",
        "Plant",
        "Tests",
        "Fibers",
        "Sessions",
        "In range",
        "Out of range",
        "In-range rate %",
        "Retests",
        "Active days",
        "First test",
        "Last test",
      ],
      data.employees.map((e) => [
        e.name,
        e.email,
        e.plant_name,
        e.tests,
        e.fibers,
        e.sessions,
        e.pass,
        e.fail,
        e.pass_rate,
        e.retests,
        e.active_days,
        fmtDateTime(e.first_test_at),
        fmtDateTime(e.last_test_at),
      ]),
      { sheetName: "Employee report", title: `Employee-wise Testing Report: ${data.range.from} to ${data.range.to}` }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <ReportHeader
        title="Employee-wise Testing Report"
        description="Who tested how many fibers, and how many of their readings were within limits"
        actions={
          <>
            {isFetching && !isLoading && <Loader2Icon className="size-4 animate-spin text-muted-foreground" />}
            <ExportButton onClick={exportEmployees} disabled={!data?.employees.length} />
            <PrintButton disabled={!data} />
          </>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-3">
        <PeriodFilter value={period} onChange={setPeriod} />
        <ScopeFilters value={scope} onChange={setScope} />
      </div>

      {isLoading ? (
        <LoadingState title="Loading employee report" description="Aggregating tests per employee..." />
      ) : isError || !data ? (
        <ErrorState description={getErrorMessage(error, "We couldn't load the employee report.")} onRetry={() => void refetch()} />
      ) : (
        <>
          <KpiGrid>
            <KpiTile label="Employees testing" value={fmtNumber(data.team.employees)} />
            <KpiTile label="Tests performed" value={fmtNumber(data.team.tests)} />
            <KpiTile label="In-range rate" value={fmtPct(data.team.pass_rate)} hint={`${fmtNumber(data.team.fail)} out of range`} />
            <KpiTile label="Retest rate" value={fmtPct(data.team.retest_rate)} hint={`${fmtNumber(data.team.retests)} retests`} />
          </KpiGrid>

          {data.employees.length === 0 ? (
            <EmptyState title="No tests in this period" description="Pick another period or plant." />
          ) : (
            <>
              <ChartCard
                title="Tests by employee"
                description={
                  data.trend_series.some((s) => s.key === "other")
                    ? "Top 4 employees by volume; everyone else is grouped as Other"
                    : "Tests per period for each employee"
                }
              >
                <EmployeeTrendChart data={data.trend} series={data.trend_series} granularity={data.range.granularity} />
              </ChartCard>

              <div className="overflow-x-auto rounded-xl border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead>Employee</TableHead>
                      <TableHead className="text-right">Tests</TableHead>
                      <TableHead className="text-right">Fibers</TableHead>
                      <TableHead className="text-right">Sessions</TableHead>
                      <TableHead>In / out of range</TableHead>
                      <TableHead>In-range rate</TableHead>
                      <TableHead className="text-right">Retests</TableHead>
                      <TableHead className="text-right">Active days</TableHead>
                      <TableHead>Last test</TableHead>
                      <TableHead className="w-8" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.employees.map((e) => (
                      <TableRow key={String(e.user_id)} className="cursor-pointer" onClick={() => setSelected(e)}>
                        <TableCell>
                          <p className="font-medium">{e.name}</p>
                          <p className="text-xs text-muted-foreground">{e.plant_name ?? e.email ?? ""}</p>
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{fmtNumber(e.tests)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtNumber(e.fibers)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtNumber(e.sessions)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <CountChip kind="pass" value={e.pass} title="In range" />
                            <CountChip kind="fail" value={e.fail} title="Out of range" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <PassRateBar pass={e.pass} fail={e.fail} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{fmtNumber(e.retests)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtNumber(e.active_days)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{fmtDateTime(e.last_test_at)}</TableCell>
                        <TableCell>
                          <ChevronRightIcon className="size-4 text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </>
      )}

      <EmployeeDetailSheet employee={selected} period={resolved} plantId={scope.plantId} onClose={() => setSelected(null)} />
    </div>
  )
}
