"use client"

import { useState, type ReactNode } from "react"
import Link, { type LinkProps } from "next/link"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDashedIcon,
  FileSpreadsheetIcon,
  Loader2Icon,
  MinusCircleIcon,
  PrinterIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ChartConfig } from "@/components/ui/chart"
import { useReportFilters } from "@/lib/hooks/use-reports"
import { pctChange, SESSION_STATUS_LABEL } from "@/lib/reports/format"
import { PERIOD_KINDS, resolvePeriod, shiftPeriod, type PeriodKind, type PeriodState } from "@/lib/reports/period"
import type { FiberResult, ReadingStatus, TestEventResult } from "@/lib/schema/reports.schema"
import { cn } from "@/lib/utils"

/**
 * Chart colours. Status hues (pass/fail) are reserved for in-range / out-of-range and always
 * appear with a label or icon; series hues follow a fixed categorical order.
 */
export const REPORT_COLORS = {
  pass: "#0ca30c",
  fail: "#d03b3b",
  neutral: "#a8a7a0",
  volume: { light: "#2a78d6", dark: "#3987e5" },
  retest: { light: "#eb6834", dark: "#d95926" },
  series: [
    { light: "#2a78d6", dark: "#3987e5" },
    { light: "#eb6834", dark: "#d95926" },
    { light: "#1baf7a", dark: "#199e70" },
    { light: "#eda100", dark: "#c98500" },
  ],
  other: { light: "#898781", dark: "#898781" },
} as const

export const resultChartConfig = {
  pass: { label: "In range", color: REPORT_COLORS.pass },
  fail: { label: "Out of range", color: REPORT_COLORS.fail },
  other: { label: "No limit / no reading", color: REPORT_COLORS.neutral },
} satisfies ChartConfig

// ---------------------------------------------------------------- layout

export function ReportHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div> : null}
    </div>
  )
}

export function ChartCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={cn("gap-4 rounded-xl border-border/60 py-5 shadow-none", className)}>
      <CardHeader className="px-5">
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent className="px-5">{children}</CardContent>
    </Card>
  )
}

export function ExportButton({ onClick, disabled }: { onClick: () => Promise<void> | void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false)
  async function handleClick() {
    setBusy(true)
    try {
      await onClick()
    } catch (error) {
      console.error(error)
      toast.error("Couldn't create the Excel file. Please try again.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Button variant="outline" size="sm" onClick={() => void handleClick()} disabled={disabled || busy}>
      {busy ? <Loader2Icon className="animate-spin" /> : <FileSpreadsheetIcon />} Export Excel
    </Button>
  )
}

/** Prints the current report page; pass `onClick` to print something other than the page itself. */
export function PrintButton({ onClick, disabled }: { onClick?: () => void; disabled?: boolean }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick ?? (() => window.print())} disabled={disabled}>
      <PrinterIcon /> Print
    </Button>
  )
}

// ---------------------------------------------------------------- filters

export function PeriodFilter({
  value,
  onChange,
  kinds = PERIOD_KINDS.map((k) => k.value),
}: {
  value: PeriodState
  onChange: (next: PeriodState) => void
  kinds?: PeriodKind[]
}) {
  const resolved = resolvePeriod(value)
  const year = Number(value.anchor.slice(0, 4))
  const years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 rounded-full border border-border/60 p-1" role="tablist">
        {PERIOD_KINDS.filter((k) => kinds.includes(k.value)).map((k) => (
          <button
            key={k.value}
            role="tab"
            aria-selected={value.kind === k.value}
            onClick={() => onChange({ ...value, kind: k.value })}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium transition-colors",
              value.kind === k.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon-sm" aria-label="Previous period" onClick={() => onChange(shiftPeriod(value, -1))}>
          <ChevronLeftIcon />
        </Button>

        {(value.kind === "daily" || value.kind === "weekly") && (
          <Input
            type="date"
            aria-label={value.kind === "weekly" ? "Any day in the week" : "Day"}
            className="h-8 w-40"
            value={value.anchor}
            onChange={(e) => e.target.value && onChange({ ...value, anchor: e.target.value })}
          />
        )}
        {value.kind === "monthly" && (
          <Input
            type="month"
            aria-label="Month"
            className="h-8 w-40"
            value={value.anchor.slice(0, 7)}
            onChange={(e) => e.target.value && onChange({ ...value, anchor: `${e.target.value}-01` })}
          />
        )}
        {value.kind === "yearly" && (
          <Select value={String(year)} onValueChange={(y) => onChange({ ...value, anchor: `${y}-01-01` })}>
            <SelectTrigger size="sm" className="w-28" aria-label="Year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {value.kind === "custom" && (
          <>
            <Input
              type="date"
              aria-label="From"
              className="h-8 w-40"
              value={value.customFrom}
              onChange={(e) => e.target.value && onChange({ ...value, customFrom: e.target.value })}
            />
            <span className="px-1 text-sm text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="To"
              className="h-8 w-40"
              value={value.customTo}
              onChange={(e) => e.target.value && onChange({ ...value, customTo: e.target.value })}
            />
          </>
        )}

        <Button variant="outline" size="icon-sm" aria-label="Next period" onClick={() => onChange(shiftPeriod(value, 1))}>
          <ChevronRightIcon />
        </Button>
      </div>

      <span className="text-sm font-medium text-muted-foreground">{resolved.label}</span>
    </div>
  )
}

const ALL = "all"

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
  width = "w-52",
}: {
  label: string
  value: number | undefined
  onChange: (value: number | undefined) => void
  options: { id: number; name: string }[]
  allLabel: string
  width?: string
}) {
  return (
    <Select value={value ? String(value) : ALL} onValueChange={(v) => onChange(v === ALL ? undefined : Number(v))}>
      <SelectTrigger size="sm" className={width} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.id} value={String(o.id)}>
            {o.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export interface ScopeValue {
  plantId?: number
  employeeId?: number
  cableProfileId?: number
}

/** Plant / employee / cable-profile filters. The plant picker hides for plant-scoped users. */
export function ScopeFilters({
  value,
  onChange,
  show = { plant: true },
}: {
  value: ScopeValue
  onChange: (next: ScopeValue) => void
  show?: { plant?: boolean; employee?: boolean; cableProfile?: boolean }
}) {
  const { data } = useReportFilters()
  if (!data) return null

  const employees = data.employees.filter((e) => !value.plantId || e.plant_id === value.plantId)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {show.plant && !data.plant_locked && (
        <FilterSelect
          label="Plant"
          value={value.plantId}
          onChange={(plantId) => onChange({ ...value, plantId, employeeId: undefined })}
          options={data.plants.map((p) => ({ id: p.id, name: p.plant_name }))}
          allLabel="All plants"
        />
      )}
      {show.employee && (
        <FilterSelect
          label="Employee"
          value={value.employeeId}
          onChange={(employeeId) => onChange({ ...value, employeeId })}
          options={employees}
          allLabel="All employees"
          width="w-48"
        />
      )}
      {show.cableProfile && (
        <FilterSelect
          label="Cable profile"
          value={value.cableProfileId}
          onChange={(cableProfileId) => onChange({ ...value, cableProfileId })}
          options={data.cable_profiles}
          allLabel="All cable profiles"
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------- tiles & badges

export function KpiTile({
  label,
  value,
  hint,
  current,
  previous,
  higherIsBetter = true,
  tone,
  href,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** With `previous`, renders a period-over-period delta. */
  current?: number | null
  previous?: number | null
  higherIsBetter?: boolean
  tone?: "pass" | "fail"
  /** Makes the whole tile a link to the records it counts. */
  href?: LinkProps["href"]
}) {
  const delta =
    current !== undefined && current !== null && previous !== undefined && previous !== null
      ? pctChange(current, previous)
      : null
  const good = delta !== null && (higherIsBetter ? delta >= 0 : delta <= 0)

  const content = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-semibold",
          tone === "pass" && "text-green-700 dark:text-green-500",
          tone === "fail" && "text-red-700 dark:text-red-400"
        )}
      >
        {value}
      </p>
      <div className="mt-0.5 flex min-h-4 flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        {delta !== null && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-medium",
              good ? "text-green-700 dark:text-green-500" : "text-red-700 dark:text-red-400"
            )}
          >
            {delta >= 0 ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
            {Math.abs(delta)}%
            <span className="font-normal text-muted-foreground">vs prev.</span>
          </span>
        )}
        {hint}
      </div>
    </>
  )

  if (href) {
    return (
      <Link href={href} className={cn(KPI_TILE_CLASS, LINK_TILE_CLASS)}>
        {content}
      </Link>
    )
  }

  return <div className={KPI_TILE_CLASS}>{content}</div>
}

const KPI_TILE_CLASS = "rounded-xl border border-border/60 bg-card px-4 py-3.5"

/** Hover / keyboard-focus affordance for a tile or card that links to its records. */
export const LINK_TILE_CLASS =
  "block outline-none transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"

export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 md:grid-cols-4", className)}>{children}</div>
}

const RESULT_META: Record<string, { label: string; className: string; icon: typeof CheckCircle2Icon }> = {
  PASS: {
    label: "In range",
    className: "border-green-600/30 bg-green-500/10 text-green-700 dark:text-green-400",
    icon: CheckCircle2Icon,
  },
  FAIL: {
    label: "Out of range",
    className: "border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400",
    icon: XCircleIcon,
  },
  NO_LIMIT: { label: "No limit", className: "border-border bg-muted/40 text-muted-foreground", icon: MinusCircleIcon },
  NO_READING: { label: "No reading", className: "border-border bg-muted/40 text-muted-foreground", icon: MinusCircleIcon },
  NONE: { label: "Not tested", className: "border-dashed border-border text-muted-foreground", icon: CircleDashedIcon },
}

export function ResultBadge({ result }: { result: FiberResult | TestEventResult }) {
  const meta = RESULT_META[result ?? "NONE"] ?? RESULT_META.NONE
  const Icon = meta.icon
  return (
    <Badge variant="outline" className={meta.className}>
      <Icon /> {meta.label}
    </Badge>
  )
}

export function SessionStatusBadge({ status }: { status: number }) {
  const className =
    status === 2
      ? "border-green-600/30 bg-green-500/10 text-green-700 dark:text-green-400"
      : status === 1
        ? "border-blue-600/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
        : "border-border bg-muted/40 text-muted-foreground"
  return (
    <Badge variant="outline" className={className}>
      {SESSION_STATUS_LABEL[status] ?? "Unknown"}
    </Badge>
  )
}

/** Count chip with status icon, e.g. ✓ 120 / ✕ 4 — colour is never the only cue. */
export function CountChip({ kind, value, title }: { kind: "pass" | "fail"; value: number; title?: string }) {
  const Icon = kind === "pass" ? CheckCircle2Icon : XCircleIcon
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
        value === 0
          ? "text-muted-foreground"
          : kind === "pass"
            ? "bg-green-500/10 text-green-700 dark:text-green-400"
            : "bg-red-500/10 text-red-700 dark:text-red-400"
      )}
    >
      <Icon className="size-3.5" />
      {value.toLocaleString("en-IN")}
    </span>
  )
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${clamped}%` }} />
    </div>
  )
}

/** In-range share as a split bar (green = in range, red = out of range) with the % as text. */
export function PassRateBar({ pass, fail }: { pass: number; fail: number }) {
  const total = pass + fail
  if (total === 0) return <span className="text-xs text-muted-foreground">–</span>
  const passPct = (pass / total) * 100
  return (
    <div className="flex min-w-32 items-center gap-2">
      <div className="flex h-1.5 flex-1 gap-0.5 overflow-hidden rounded-full">
        {pass > 0 && <div className="h-full rounded-full" style={{ width: `${passPct}%`, background: REPORT_COLORS.pass }} />}
        {fail > 0 && <div className="h-full rounded-full" style={{ width: `${100 - passPct}%`, background: REPORT_COLORS.fail }} />}
      </div>
      <span className="w-12 text-right text-xs tabular-nums">{passPct.toFixed(1)}%</span>
    </div>
  )
}

export const READING_CELL_CLASS: Record<ReadingStatus, string> = {
  in_range: "bg-green-500/15 text-green-800 dark:text-green-300",
  out_of_range: "bg-red-500/20 text-red-800 font-semibold dark:text-red-300",
  no_limit: "bg-muted/60 text-foreground",
  not_tested: "text-muted-foreground/60",
}

export function ColorLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("rounded px-1.5 py-0.5", READING_CELL_CLASS.in_range)}>0.32</span> In range
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("rounded px-1.5 py-0.5", READING_CELL_CLASS.out_of_range)}>0.45 ▲</span> Out of range (▲ above
        max, ▼ below min)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("rounded px-1.5 py-0.5", READING_CELL_CLASS.no_limit)}>0.30</span> No limit configured
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("rounded px-1.5 py-0.5", READING_CELL_CLASS.not_tested)}>—</span> Not tested
      </span>
    </div>
  )
}
