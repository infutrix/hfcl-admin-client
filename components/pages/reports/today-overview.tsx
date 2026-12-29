"use client"

import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useLiveStatus } from "@/lib/hooks/use-reports"
import { fmtNumber, fmtPct, type SessionStatusParam } from "@/lib/reports/format"
import { ChartCard, KpiGrid, KpiTile } from "./shared"

const LIVE_HREF = "/reports/live"
const TESTING_TODAY_HREF = { pathname: "/reports/testing", query: { period: "daily" } }

/** Home-page strip: today's testing at a glance, refreshed with the live feed. */
export function TodayTestingOverview() {
  const { data } = useLiveStatus(undefined, false)
  if (!data) return null
  const k = data.kpis

  return (
    <ChartCard
      title="Testing today"
      description="Refreshes every 10 seconds"
      action={
        <Button variant="outline" size="sm" asChild>
          <Link href="/reports/live">
            Live status <ArrowRightIcon />
          </Link>
        </Button>
      }
    >
      <KpiGrid className="xl:grid-cols-6">
        <KpiTile label="Testing now" value={fmtNumber(k.live_sessions)} hint="sessions" href={LIVE_HREF} />
        <KpiTile label="Active testers" value={fmtNumber(k.active_testers)} hint="last 15 min" href={LIVE_HREF} />
        <KpiTile
          label="Tests today"
          value={fmtNumber(k.tests_today)}
          hint={`${fmtNumber(k.tests_last_hour)} last hour`}
          href={TESTING_TODAY_HREF}
        />
        <KpiTile
          label="In range"
          tone="pass"
          value={fmtNumber(k.pass_today)}
          hint={`${fmtPct(k.pass_rate_today)} pass rate`}
          href={TESTING_TODAY_HREF}
        />
        <KpiTile label="Out of range" tone="fail" value={fmtNumber(k.fail_today)} href={TESTING_TODAY_HREF} />
        <KpiTile
          label="Sessions in progress"
          value={fmtNumber(k.sessions_in_progress)}
          href={{ pathname: "/reports/batches", query: { status: "in_progress" satisfies SessionStatusParam } }}
        />
      </KpiGrid>
    </ChartCard>
  )
}
