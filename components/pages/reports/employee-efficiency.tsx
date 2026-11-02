"use client"

import { useState } from "react"
import { InfoIcon, Loader2Icon, TrophyIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { ErrorState } from "@/components/ui/error-state"
import { EmptyState } from "@/components/ui/empty-state"
import { LoadingState } from "@/components/ui/loading-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useEmployeeReport } from "@/lib/hooks/use-reports"
import { downloadExcel } from "@/lib/reports/excel"
import { fmtDuration, fmtMinutes, fmtNumber, fmtPct } from "@/lib/reports/format"
import { defaultPeriod, resolvePeriod, type PeriodState } from "@/lib/reports/period"
import { RankingBarChart } from "./charts"
import {
  ChartCard,
  ExportButton,
  PrintButton,
  KpiGrid,
  KpiTile,
  PeriodFilter,
  ProgressBar,
  ReportHeader,
  ScopeFilters,
  type ScopeValue,
} from "./shared"

function ScoreCell({ score }: { score: number }) {
  return (
    <div className="flex min-w-28 items-center gap-2">
      <ProgressBar value={score} className="h-2 flex-1" />
      <span className="w-8 text-right text-sm font-semibold tabular-nums">{score}</span>
    </div>
  )
}

export default function EmployeeEfficiency() {
  const [period, setPeriod] = useState<PeriodState>(() => defaultPeriod("weekly"))
  const [scope, setScope] = useState<ScopeValue>({})
  const resolved = resolvePeriod(period)

  const { data, isLoading, isError, error, refetch, isFetching } = useEmployeeReport({
    from: resolved.from,
    to: resolved.to,
    granularity: resolved.granularity,
    plant_id: scope.plantId,
  })

  const ranked = data ? [...data.employees].sort((a, b) => a.efficiency_rank - b.efficiency_rank) : []
  const byThroughput = [...ranked].sort((a, b) => b.tests_per_hour - a.tests_per_hour)

  function exportEfficiency() {
    if (!data) return
    return downloadExcel(
      `employee-efficiency_${data.range.from}_${data.range.to}`,
      [
        "Rank",
        "Employee",
        "Plant",
        "Efficiency score",
        "Tests / active hour",
        "Avg cycle (s)",
        "First-pass yield %",
        "In-range rate %",
        "Retest rate %",
        "Tests",
        "Active hours",
        "Working time (min)",
      ],
      ranked.map((e) => [
        e.efficiency_rank,
        e.name,
        e.plant_name,
        e.efficiency_score,
        e.tests_per_hour,
        e.avg_cycle_seconds,
        e.first_pass_yield,
        e.pass_rate,
        e.retest_rate,
        e.tests,
        e.active_hours,
        e.working_minutes,
      ]),
      { sheetName: "Employee efficiency", title: `Employee Efficiency: ${data.range.from} to ${data.range.to}` }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <ReportHeader
        title="Employee Efficiency"
        description="Throughput, speed and first-time quality of each tester"
        actions={
          <>
            {isFetching && !isLoading && <Loader2Icon className="size-4 animate-spin text-muted-foreground" />}
            <ExportButton onClick={exportEfficiency} disabled={!ranked.length} />
            <PrintButton disabled={!data} />
          </>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-3">
        <PeriodFilter value={period} onChange={setPeriod} />
        <ScopeFilters value={scope} onChange={setScope} />
      </div>

      {isLoading ? (
        <LoadingState title="Loading efficiency" description="Calculating throughput and quality..." />
      ) : isError || !data ? (
        <ErrorState description={getErrorMessage(error, "We couldn't load employee efficiency.")} onRetry={() => void refetch()} />
      ) : ranked.length === 0 ? (
        <EmptyState title="No tests in this period" description="Pick another period or plant." />
      ) : (
        <>
          <KpiGrid className="xl:grid-cols-5">
            <KpiTile label="Team avg score" value={data.team.avg_efficiency_score ?? "–"} hint="out of 100" />
            <KpiTile label="Avg tests / active hour" value={data.team.avg_tests_per_hour ?? "–"} />
            <KpiTile label="Best tests / active hour" value={data.team.best_tests_per_hour ?? "–"} hint={byThroughput[0]?.name} />
            <KpiTile label="Avg cycle time" value={fmtDuration(data.team.avg_cycle_seconds)} hint="between consecutive tests" />
            <KpiTile label="Team in-range rate" value={fmtPct(data.team.pass_rate)} />
          </KpiGrid>

          <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs text-muted-foreground">
            <InfoIcon className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-medium text-foreground">Efficiency score (0–100)</span> = 50% throughput (tests per active
              hour relative to the fastest tester this period) + 30% first-pass yield (first attempts in range) + 20% low
              retests. An <em>active hour</em> is a clock hour with at least one test; <em>cycle time</em> is the working span
              of each day divided by the gaps between its tests.
            </p>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <ChartCard title="Efficiency score" description="Ranked, highest first">
              <RankingBarChart label="Score" data={ranked.slice(0, 15).map((e) => ({ name: e.name, value: e.efficiency_score }))} />
            </ChartCard>
            <ChartCard title="Throughput" description="Tests per active hour">
              <RankingBarChart
                label="Tests / hour"
                valueFormatter={(v) => v.toFixed(1)}
                data={byThroughput
                  .slice(0, 15)
                  .map((e) => ({ name: e.name, value: e.tests_per_hour }))}
              />
            </ChartCard>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-12">Rank</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead className="text-right">Tests / hr</TableHead>
                  <TableHead className="text-right">Avg cycle</TableHead>
                  <TableHead className="text-right">First-pass yield</TableHead>
                  <TableHead className="text-right">In-range rate</TableHead>
                  <TableHead className="text-right">Retest rate</TableHead>
                  <TableHead className="text-right">Tests</TableHead>
                  <TableHead className="text-right">Active hrs</TableHead>
                  <TableHead className="text-right">Working time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranked.map((e) => (
                  <TableRow key={String(e.user_id)}>
                    <TableCell>
                      {e.efficiency_rank === 1 ? (
                        <Badge variant="outline" className="gap-1">
                          <TrophyIcon /> 1
                        </Badge>
                      ) : (
                        <span className="pl-2 font-mono text-xs text-muted-foreground">{e.efficiency_rank}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{e.name}</p>
                      <p className="text-xs text-muted-foreground">{e.plant_name ?? ""}</p>
                    </TableCell>
                    <TableCell>
                      <ScoreCell score={e.efficiency_score} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{e.tests_per_hour.toFixed(1)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtDuration(e.avg_cycle_seconds)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtPct(e.first_pass_yield)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtPct(e.pass_rate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtPct(e.retest_rate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(e.tests)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(e.active_hours)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMinutes(e.working_minutes)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
