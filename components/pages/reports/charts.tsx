"use client"

import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { bucketLabel, bucketTitle } from "@/lib/reports/period"
import type { ReportGranularity, TestingTrendPoint } from "@/lib/schema/reports.schema"
import { REPORT_COLORS, resultChartConfig } from "./shared"

const AXIS = { tickLine: false, axisLine: false, tickMargin: 8 } as const

type TitledPayload = { payload?: { title?: string } }[]

function titleFromPayload(_: unknown, payload: unknown): string {
  return (payload as TitledPayload)?.[0]?.payload?.title ?? ""
}

/** Stacked tests per bucket: in range / out of range / other. */
export function TestingTrendChart({
  data,
  granularity,
  className = "h-72",
}: {
  data: TestingTrendPoint[]
  granularity: ReportGranularity
  className?: string
}) {
  const multiYear = granularity === "month" && new Set(data.map((d) => d.bucket.slice(0, 4))).size > 1
  const rows = data.map((d) => ({
    label: bucketLabel(d.bucket, granularity, multiYear),
    title: bucketTitle(d.bucket, granularity),
    pass: d.pass,
    fail: d.fail,
    other: d.no_limit + d.no_reading,
  }))

  return (
    <ChartContainer config={resultChartConfig} className={`aspect-auto w-full ${className}`}>
      <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap="20%">
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" {...AXIS} minTickGap={16} />
        <YAxis {...AXIS} allowDecimals={false} width={44} />
        <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={<ChartTooltipContent labelFormatter={titleFromPayload} />} />
        <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
        <Bar dataKey="pass" stackId="t" fill="var(--color-pass)" stroke="var(--background)" strokeWidth={1} />
        <Bar dataKey="fail" stackId="t" fill="var(--color-fail)" stroke="var(--background)" strokeWidth={1} />
        <Bar dataKey="other" stackId="t" fill="var(--color-other)" stroke="var(--background)" strokeWidth={1} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}

const hourConfig = {
  tests: { label: "Tests", theme: REPORT_COLORS.volume },
} satisfies ChartConfig

export function HourOfDayChart({ data }: { data: { hour: number; tests: number }[] }) {
  const rows = data.map((d) => ({
    label: String(d.hour).padStart(2, "0"),
    title: `${String(d.hour).padStart(2, "0")}:00 – ${String(d.hour).padStart(2, "0")}:59`,
    tests: d.tests,
  }))
  return (
    <ChartContainer config={hourConfig} className="aspect-auto h-56 w-full">
      <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap="15%">
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" {...AXIS} interval={1} />
        <YAxis {...AXIS} allowDecimals={false} width={40} />
        <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={<ChartTooltipContent labelFormatter={titleFromPayload} />} />
        <Bar dataKey="tests" fill="var(--color-tests)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}

/** One line per employee (top N + "Other"), colours in fixed categorical order. */
export function EmployeeTrendChart({
  data,
  series,
  granularity,
}: {
  data: ({ bucket: string } & Record<string, number | string>)[]
  series: { key: string; name: string }[]
  granularity: ReportGranularity
}) {
  const config: ChartConfig = Object.fromEntries(
    series.map((s, i) => [
      s.key,
      { label: s.name, theme: s.key === "other" ? REPORT_COLORS.other : REPORT_COLORS.series[i % REPORT_COLORS.series.length] },
    ])
  )
  const multiYear = granularity === "month" && new Set(data.map((d) => d.bucket.slice(0, 4))).size > 1
  const rows = data.map((d) => ({
    ...d,
    label: bucketLabel(d.bucket, granularity, multiYear),
    title: bucketTitle(d.bucket, granularity),
  }))

  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <LineChart data={rows} margin={{ left: 0, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" {...AXIS} minTickGap={16} />
        <YAxis {...AXIS} allowDecimals={false} width={44} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={titleFromPayload} />} />
        <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
        {series.map((s) => (
          <Line
            key={s.key}
            dataKey={s.key}
            type="linear"
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            dot={rows.length <= 31 ? { r: 3 } : false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background)" }}
          />
        ))}
      </LineChart>
    </ChartContainer>
  )
}

/** Horizontal ranking bars for a single metric (one series, so no legend). */
export function RankingBarChart({
  data,
  label,
  valueFormatter = (v) => String(v),
}: {
  data: { name: string; value: number }[]
  label: string
  valueFormatter?: (value: number) => string
}) {
  const config = { value: { label, theme: REPORT_COLORS.volume } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: Math.max(160, data.length * 36 + 40) }}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 48, top: 4 }} barCategoryGap="25%">
        <CartesianGrid horizontal={false} />
        <XAxis type="number" {...AXIS} allowDecimals={false} />
        <YAxis type="category" dataKey="name" {...AXIS} width={120} />
        <ChartTooltip
          cursor={{ fillOpacity: 0.4 }}
          content={
            <ChartTooltipContent
              hideIndicator
              formatter={(value) => (
                <span>
                  {label}: <span className="font-mono font-medium tabular-nums">{valueFormatter(Number(value))}</span>
                </span>
              )}
            />
          }
        />
        <Bar
          dataKey="value"
          fill="var(--color-value)"
          radius={[0, 4, 4, 0]}
          maxBarSize={24}
          label={{ position: "right", fontSize: 11, fill: "var(--muted-foreground)", formatter: (v: unknown) => valueFormatter(Number(v)) }}
        />
      </BarChart>
    </ChartContainer>
  )
}

const minuteConfig = {
  ok: { label: "Other tests", theme: REPORT_COLORS.volume },
  fail: { label: "Out of range", color: REPORT_COLORS.fail },
} satisfies ChartConfig

/** Tests per minute over the last hour (live view). */
export function MinuteActivityChart({ data }: { data: { minute: string; tests: number; fail: number }[] }) {
  const rows = data.map((d) => ({
    label: d.minute.slice(11, 16),
    title: d.minute.slice(11, 16),
    ok: d.tests - d.fail,
    fail: d.fail,
  }))
  return (
    <ChartContainer config={minuteConfig} className="aspect-auto h-44 w-full">
      <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap="10%">
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" {...AXIS} interval={9} />
        <YAxis {...AXIS} allowDecimals={false} width={32} />
        <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={<ChartTooltipContent labelFormatter={titleFromPayload} />} />
        <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
        <Bar dataKey="ok" stackId="m" fill="var(--color-ok)" stroke="var(--background)" strokeWidth={1} />
        <Bar dataKey="fail" stackId="m" fill="var(--color-fail)" stroke="var(--background)" strokeWidth={1} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}
