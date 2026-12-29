"use client"

import { useState } from "react"
import Link, { type LinkProps } from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useLimitSummary } from "@/lib/hooks/use-reports"
import { fmtAgo, fmtNumber } from "@/lib/reports/format"
import { addDays, today } from "@/lib/reports/period"
import type { LimitSummary } from "@/lib/schema/reports.schema"
import { cn } from "@/lib/utils"
import { ChartCard, CountChip, LINK_TILE_CLASS, PassRateBar } from "./shared"

const WINDOWS = [
  { value: "today", label: "Today", days: 1 },
  { value: "7d", label: "7 days", days: 7 },
  { value: "30d", label: "30 days", days: 30 },
] as const
type WindowValue = (typeof WINDOWS)[number]["value"]

type WavelengthSummary = LimitSummary["by_wavelength"][number]

const UNIT = "dB/km"

/** "0.345" when every profile uses the same limit, "0.3–0.4" when they differ. */
function limitText(low: number | null, high: number | null): string | null {
  if (low === null || high === null) return null
  return low === high ? `${low}` : `${low}–${high}`
}

function tests(n: number): string {
  return `${fmtNumber(n)} ${n === 1 ? "test" : "tests"}`
}

/** The headline QA asked for, e.g. "12 tests exceeded 0.345 dB/km at 1310 nm". */
function headline(w: WavelengthSummary): string {
  const at = `at ${w.wavelength_nm} nm`
  if (w.in_range + w.out_of_range === 0) return `No limit configured ${at}`
  if (w.out_of_range === 0) return `All ${tests(w.in_range)} within limit ${at}`
  const parts: string[] = []
  const max = limitText(w.max_limit_low, w.max_limit_high)
  const min = limitText(w.min_limit_low, w.min_limit_high)
  if (w.above_max > 0) parts.push(`${tests(w.above_max)} exceeded ${max ?? "the max"} ${UNIT} ${at}`)
  if (w.below_min > 0) parts.push(`${tests(w.below_min)} below ${min ?? "the min"} ${UNIT} ${at}`)
  return parts.join(" · ")
}

function WavelengthTile({ w, href }: { w: WavelengthSummary; href: LinkProps["href"] }) {
  const max = limitText(w.max_limit_low, w.max_limit_high)
  const min = limitText(w.min_limit_low, w.min_limit_high)
  return (
    <Link
      href={href}
      title={`Open the testing report for ${w.wavelength_nm} nm in this period`}
      className={cn(LINK_TILE_CLASS, "flex flex-col gap-3 rounded-xl bg-card px-5 py-4 shadow-card ring-1 ring-border")}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold">{w.wavelength_nm} nm</p>
        <p className="text-xs text-muted-foreground">
          {min !== null || max !== null ? `Limit ${min ?? "–"} – ${max ?? "–"} ${UNIT}` : "No limit"}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-2xl font-semibold tabular-nums text-green-700 dark:text-green-500">{fmtNumber(w.in_range)}</p>
          <p className="text-xs text-muted-foreground">within range</p>
        </div>
        <div>
          <p className="text-2xl font-semibold tabular-nums text-red-700 dark:text-red-400">{fmtNumber(w.out_of_range)}</p>
          <p className="text-xs text-muted-foreground">out of range</p>
        </div>
      </div>
      <PassRateBar pass={w.in_range} fail={w.out_of_range} />
      <p className={cn("text-sm", w.out_of_range > 0 ? "font-medium text-red-700 dark:text-red-400" : "text-muted-foreground")}>
        {headline(w)}
      </p>
      {w.no_limit > 0 && (
        <p className="text-xs text-muted-foreground">{tests(w.no_limit)} on profiles without a limit</p>
      )}
    </Link>
  )
}

function RunsTable({ data }: { data: LimitSummary }) {
  if (data.runs.length === 0) return null
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">By cable run</h3>
        <p className="text-xs text-muted-foreground">
          {data.totals.runs > data.runs.length
            ? `Top ${data.runs.length} of ${fmtNumber(data.totals.runs)} runs, most out of range first`
            : "Most out of range first"}
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border/60">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Cable run</TableHead>
              <TableHead>Profile</TableHead>
              {data.by_wavelength.map((w) => (
                <TableHead key={w.wavelength_nm}>{w.wavelength_nm} nm</TableHead>
              ))}
              <TableHead>Last test</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.runs.map((run) => (
              <TableRow key={run.id}>
                <TableCell>
                  <Link href={`/reports/batches/${run.id}`} className="font-medium hover:underline">
                    {run.batch_name || `Session #${run.id}`}
                  </Link>
                </TableCell>
                <TableCell className="text-xs">{run.cable_profile_name ?? "–"}</TableCell>
                {run.by_wavelength.map((w) => (
                  <TableCell key={w.wavelength_nm}>
                    <div className="flex gap-1">
                      <CountChip kind="pass" value={w.in_range} title={`Within range at ${w.wavelength_nm} nm`} />
                      <CountChip kind="fail" value={w.out_of_range} title={`Out of range at ${w.wavelength_nm} nm`} />
                    </div>
                  </TableCell>
                ))}
                <TableCell className="text-xs text-muted-foreground">{fmtAgo(run.last_test_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

/** Home-page summary: tests within vs. outside the attenuation limit, per wavelength and per cable run. */
export function LimitSummaryOverview() {
  const [windowValue, setWindowValue] = useState<WindowValue>("7d")
  const days = WINDOWS.find((w) => w.value === windowValue)!.days
  const to = today()
  const from = addDays(to, -(days - 1))
  const { data, isLoading, isError, error, refetch } = useLimitSummary({ from, to })

  // Carry the selected window to the reports the tiles and the "All runs" button open.
  const testingHref: LinkProps["href"] =
    days === 1
      ? { pathname: "/reports/testing", query: { period: "daily" } }
      : { pathname: "/reports/testing", query: { period: "custom", from, to } }
  const runsHref: LinkProps["href"] = { pathname: "/reports/batches", query: { from, to } }

  const windowToggle = (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 rounded-full border border-border/60 p-1">
        {WINDOWS.map((w) => (
          <button
            key={w.value}
            onClick={() => setWindowValue(w.value)}
            aria-pressed={windowValue === w.value}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium transition-colors",
              windowValue === w.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {w.label}
          </button>
        ))}
      </div>
      <Button variant="outline" size="sm" asChild>
        <Link href={runsHref}>
          All runs <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </Button>
    </div>
  )

  const totals = data?.totals
  const description = totals
    ? `${fmtNumber(totals.out_of_range)} of ${fmtNumber(totals.in_range + totals.out_of_range)} judged tests out of range · ` +
      `${fmtNumber(totals.runs_with_out_of_range)} of ${fmtNumber(totals.runs)} cable runs affected`
    : "Tests within vs. outside each wavelength's attenuation limit"

  return (
    <ChartCard title="Attenuation limits" description={description} action={windowToggle}>
      {isLoading ? (
        <div className="grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-muted/50" />
          ))}
        </div>
      ) : isError || !data ? (
        <ErrorState description={getErrorMessage(error, "We couldn't load the limit summary.")} onRetry={() => void refetch()} />
      ) : data.by_wavelength.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No tests recorded in this period.</p>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.by_wavelength.map((w) => (
              <WavelengthTile key={w.wavelength_nm} w={w} href={testingHref} />
            ))}
          </div>
          <RunsTable data={data} />
        </div>
      )}
    </ChartCard>
  )
}
