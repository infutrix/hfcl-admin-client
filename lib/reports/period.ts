import type { ReportGranularity } from "@/lib/schema/reports.schema"

export type PeriodKind = "daily" | "weekly" | "monthly" | "yearly" | "custom"

export const PERIOD_KINDS: { value: PeriodKind; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "custom", label: "Custom" },
]

export interface PeriodState {
  kind: PeriodKind
  /** Any day inside the selected day / week / month / year. */
  anchor: string
  customFrom: string
  customTo: string
}

export interface ResolvedPeriod {
  from: string
  to: string
  /** Undefined lets the API pick from the range length. */
  granularity?: ReportGranularity
  label: string
}

const pad = (n: number) => String(n).padStart(2, "0")

/** Local-calendar date helpers; report days are plain YYYY-MM-DD strings. */
export function toDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/** A `YYYY-MM-DD` URL param, or undefined when missing or malformed. */
export function parseDayParam(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  return Number.isNaN(parseDay(value).getTime()) ? undefined : value
}

export function today(): string {
  return toDay(new Date())
}

export function addDays(day: string, days: number): string {
  const d = parseDay(day)
  d.setDate(d.getDate() + days)
  return toDay(d)
}

function addMonths(day: string, months: number): string {
  const d = parseDay(day)
  return toDay(new Date(d.getFullYear(), d.getMonth() + months, 1))
}

function mondayOf(day: string): string {
  const d = parseDay(day)
  return addDays(day, -((d.getDay() + 6) % 7))
}

const dayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" })
const weekdayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" })

export function defaultPeriod(kind: PeriodKind = "daily"): PeriodState {
  const t = today()
  return { kind, anchor: t, customFrom: addDays(t, -29), customTo: t }
}

export function resolvePeriod(p: PeriodState): ResolvedPeriod {
  const a = parseDay(p.anchor)
  switch (p.kind) {
    case "daily":
      return { from: p.anchor, to: p.anchor, granularity: "hour", label: weekdayFmt.format(a) }
    case "weekly": {
      const from = mondayOf(p.anchor)
      const to = addDays(from, 6)
      return {
        from,
        to,
        granularity: "day",
        label: `${dayFmt.format(parseDay(from))} – ${dayFmt.format(parseDay(to))}`,
      }
    }
    case "monthly": {
      const from = toDay(new Date(a.getFullYear(), a.getMonth(), 1))
      const to = toDay(new Date(a.getFullYear(), a.getMonth() + 1, 0))
      return { from, to, granularity: "day", label: monthFmt.format(a) }
    }
    case "yearly":
      return {
        from: `${a.getFullYear()}-01-01`,
        to: `${a.getFullYear()}-12-31`,
        granularity: "month",
        label: String(a.getFullYear()),
      }
    case "custom": {
      const [from, to] = p.customFrom <= p.customTo ? [p.customFrom, p.customTo] : [p.customTo, p.customFrom]
      return {
        from,
        to,
        label: `${dayFmt.format(parseDay(from))} – ${dayFmt.format(parseDay(to))}`,
      }
    }
  }
}

/** Moves the anchor one period back (-1) or forward (+1). */
export function shiftPeriod(p: PeriodState, direction: -1 | 1): PeriodState {
  switch (p.kind) {
    case "daily":
      return { ...p, anchor: addDays(p.anchor, direction) }
    case "weekly":
      return { ...p, anchor: addDays(p.anchor, 7 * direction) }
    case "monthly":
      return { ...p, anchor: addMonths(p.anchor, direction) }
    case "yearly":
      return { ...p, anchor: addMonths(p.anchor, 12 * direction) }
    case "custom": {
      const span = Math.round((parseDay(p.customTo).getTime() - parseDay(p.customFrom).getTime()) / 86_400_000) + 1
      return {
        ...p,
        customFrom: addDays(p.customFrom, span * direction),
        customTo: addDays(p.customTo, span * direction),
      }
    }
  }
}

const shortDayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" })
const shortMonthFmt = new Intl.DateTimeFormat("en-IN", { month: "short" })
const shortMonthYearFmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" })

/** Axis label for an API bucket key ('YYYY-MM-DD HH:00', 'YYYY-MM-DD' or 'YYYY-MM'). */
export function bucketLabel(bucket: string, granularity: ReportGranularity, multiYear = false): string {
  if (granularity === "hour") return bucket.slice(11, 16)
  if (granularity === "month") {
    const d = parseDay(`${bucket}-01`)
    return (multiYear ? shortMonthYearFmt : shortMonthFmt).format(d)
  }
  const label = shortDayFmt.format(parseDay(bucket))
  return granularity === "week" ? `Wk ${label}` : label
}

/** Long label for tooltips. */
export function bucketTitle(bucket: string, granularity: ReportGranularity): string {
  if (granularity === "hour") {
    const hour = Number(bucket.slice(11, 13))
    return `${dayFmt.format(parseDay(bucket.slice(0, 10)))}, ${pad(hour)}:00 – ${pad(hour)}:59`
  }
  if (granularity === "month") return monthFmt.format(parseDay(`${bucket}-01`))
  if (granularity === "week") {
    const from = bucket
    return `Week of ${dayFmt.format(parseDay(from))}`
  }
  return weekdayFmt.format(parseDay(bucket))
}
