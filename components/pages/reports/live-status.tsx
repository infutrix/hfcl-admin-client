"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PauseIcon, PlayIcon, RadioIcon, RefreshCwIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { LoadingState } from "@/components/ui/loading-state"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useLiveStatus } from "@/lib/hooks/use-reports"
import { fmtAgo, fmtNumber, fmtPct, fmtTime } from "@/lib/reports/format"
import type { LiveSessionState, LiveStatus as LiveStatusData } from "@/lib/schema/reports.schema"
import { cn } from "@/lib/utils"
import { MinuteActivityChart } from "./charts"
import {
  ChartCard,
  CountChip,
  KpiGrid,
  KpiTile,
  ProgressBar,
  ReportHeader,
  ResultBadge,
  ScopeFilters,
  type ScopeValue,
} from "./shared"

const STATE_META: Record<LiveSessionState, { label: string; className: string; dot: string }> = {
  live: {
    label: "Testing now",
    className: "border-green-600/30 bg-green-500/10 text-green-700 dark:text-green-400",
    dot: "bg-green-500 animate-pulse",
  },
  idle: { label: "Idle", className: "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400", dot: "bg-amber-500" },
  stalled: { label: "No tests today", className: "border-border bg-muted/40 text-muted-foreground", dot: "bg-muted-foreground/50" },
}

function StateBadge({ state }: { state: LiveSessionState }) {
  const meta = STATE_META[state]
  return (
    <Badge variant="outline" className={meta.className}>
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </Badge>
  )
}

/** Re-renders every 15 s so "x m ago" labels stay current between data refreshes. */
function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(t)
  }, [intervalMs])
  return now
}

function SessionCard({ session, now }: { session: LiveStatusData["sessions"][number]; now: number }) {
  const s = session.stats
  return (
    <Link
      href={`/reports/batches/${session.id}`}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40",
        session.state === "live" ? "border-green-600/40" : "border-border/60"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{session.batch_name}</p>
          <p className="truncate text-xs text-muted-foreground">
            Drum {session.drum_number ?? "–"} · {session.cable_profile_name ?? "–"}
          </p>
        </div>
        <StateBadge state={session.state} />
      </div>

      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>
            {fmtNumber(s.tested_fibers)} / {fmtNumber(s.total_fibers)} fibers
          </span>
          <span>{fmtPct(s.progress_pct)}</span>
        </div>
        <ProgressBar value={s.progress_pct} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          <CountChip kind="pass" value={s.pass_fibers} title="Fibers in range" />
          <CountChip kind="fail" value={s.fail_fibers} title="Fibers out of range" />
        </div>
        <span className="text-xs text-muted-foreground">{fmtNumber(session.tests_last_hour)} tests last hr</span>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border/60 pt-2 text-xs">
        <span className="text-muted-foreground">Operator</span>
        <span className="truncate text-right">{session.operator_name ?? "–"}</span>
        <span className="text-muted-foreground">OTDR</span>
        <span className="truncate text-right">{session.otdr_device_name ?? "–"}</span>
        <span className="text-muted-foreground">Plant</span>
        <span className="truncate text-right">{session.plant_name ?? "–"}</span>
        <span className="text-muted-foreground">Last test</span>
        <span className="text-right">{fmtAgo(session.last_test_at, now)}</span>
      </div>
    </Link>
  )
}

export default function LiveStatus() {
  const [scope, setScope] = useState<ScopeValue>({})
  const [paused, setPaused] = useState(false)
  const now = useNow()
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useLiveStatus(scope.plantId, paused)

  return (
    <div className="flex flex-col gap-5">
      <ReportHeader
        title="Live Testing Status"
        description="What is being tested right now across the shop floor"
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn("size-2 rounded-full", paused ? "bg-muted-foreground/50" : "animate-pulse bg-green-500")} />
              {paused ? "Paused" : "Auto-refresh 10s"} · updated {dataUpdatedAt ? fmtTime(new Date(dataUpdatedAt).toISOString()) : "–"}
            </span>
            <Button variant="outline" size="sm" onClick={() => setPaused((p) => !p)}>
              {paused ? <PlayIcon /> : <PauseIcon />} {paused ? "Resume" : "Pause"}
            </Button>
            <Button variant="outline" size="icon-sm" aria-label="Refresh now" onClick={() => void refetch()}>
              <RefreshCwIcon className={cn(isFetching && "animate-spin")} />
            </Button>
          </>
        }
      />

      <ScopeFilters value={scope} onChange={setScope} />

      {isLoading ? (
        <LoadingState title="Connecting to live status" description="Fetching current activity..." />
      ) : isError || !data ? (
        <ErrorState description={getErrorMessage(error, "We couldn't load live status.")} onRetry={() => void refetch()} />
      ) : (
        <>
          <KpiGrid className="xl:grid-cols-6">
            <KpiTile label="Testing now" value={fmtNumber(data.kpis.live_sessions)} hint="sessions tested in last 10 min" />
            <KpiTile label="Active testers" value={fmtNumber(data.kpis.active_testers)} hint={`${fmtNumber(data.kpis.testers_today)} today`} />
            <KpiTile label="Tests last 15 min" value={fmtNumber(data.kpis.tests_last_15m)} hint={`${fmtNumber(data.kpis.tests_last_hour)} last hour`} />
            <KpiTile label="Tests today" value={fmtNumber(data.kpis.tests_today)} />
            <KpiTile
              label="In range today"
              tone="pass"
              value={fmtNumber(data.kpis.pass_today)}
              hint={`${fmtPct(data.kpis.pass_rate_today)} pass rate`}
            />
            <KpiTile label="Out of range today" tone="fail" value={fmtNumber(data.kpis.fail_today)} />
          </KpiGrid>

          <ChartCard title="Last 60 minutes" description="Tests per minute">
            <MinuteActivityChart data={data.per_minute} />
          </ChartCard>

          <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
            <ChartCard
              title="Sessions"
              description={`${fmtNumber(data.kpis.sessions_in_progress)} in progress · sessions tested today or still open`}
            >
              {data.sessions.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                  <RadioIcon className="size-6" />
                  No active batch sessions right now.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {data.sessions.map((s) => (
                    <SessionCard key={s.id} session={s} now={now} />
                  ))}
                </div>
              )}
            </ChartCard>

            <div className="flex flex-col gap-5">
              <ChartCard title="Testers in the last hour">
                {data.testers.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">Nobody has tested in the last hour.</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {data.testers.map((t) => (
                      <li key={String(t.user_id)} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{t.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {fmtNumber(t.tests)} tests · {fmtNumber(t.sessions)} sessions · {fmtAgo(t.last_test_at, now)}
                          </p>
                        </div>
                        <CountChip kind="fail" value={t.fail} title="Out of range" />
                      </li>
                    ))}
                  </ul>
                )}
              </ChartCard>

              <ChartCard title="Recent tests" description="Latest 25 submissions">
                {data.recent.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">No tests in the last 7 days.</p>
                ) : (
                  <ul className="max-h-[520px] divide-y divide-border/60 overflow-y-auto">
                    {data.recent.map((r) => (
                      <li key={r.id} className="flex items-start justify-between gap-3 py-2">
                        <div className="min-w-0 text-xs">
                          <p className="truncate text-sm">
                            Fiber <span className="font-mono font-medium">{r.fiber_number}</span>
                            {r.attempt > 1 && <span className="text-muted-foreground"> · attempt {r.attempt}</span>}
                          </p>
                          <p className="truncate text-muted-foreground">
                            {r.batch_name ?? "–"} · {r.tested_by} · {fmtAgo(r.tested_at, now)}
                          </p>
                        </div>
                        <ResultBadge result={r.result} />
                      </li>
                    ))}
                  </ul>
                )}
              </ChartCard>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
