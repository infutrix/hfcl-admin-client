const numberFmt = new Intl.NumberFormat("en-IN")
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})
const timeFmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })

export function fmtNumber(value: number | null | undefined): string {
  return value === null || value === undefined ? "–" : numberFmt.format(value)
}

export function fmtPct(value: number | null | undefined): string {
  return value === null || value === undefined ? "–" : `${value.toFixed(1)}%`
}

export function fmtDateTime(value: string | null | undefined): string {
  return value ? dateTimeFmt.format(new Date(value)) : "–"
}

export function fmtTime(value: string | null | undefined): string {
  return value ? timeFmt.format(new Date(value)) : "–"
}

/** "45s", "3m 20s", "1h 05m". */
export function fmtDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "–"
  if (seconds < 60) return `${Math.round(seconds)}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${String(Math.round(seconds % 60)).padStart(2, "0")}s`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`
}

export function fmtMinutes(minutes: number | null | undefined): string {
  return minutes === null || minutes === undefined ? "–" : fmtDuration(minutes * 60)
}

/** "just now", "4m ago", "2h ago", "3d ago". */
export function fmtAgo(value: string | null | undefined, now = Date.now()): string {
  if (!value) return "never"
  const seconds = Math.max(0, Math.round((now - new Date(value).getTime()) / 1000))
  if (seconds < 45) return "just now"
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h ago`
  return `${Math.round(seconds / 86_400)}d ago`
}

export function fmtLimit(min: number | null, max: number | null, unit = "dB/km"): string {
  if (min === null && max === null) return "No limit"
  if (min === null) return `≤ ${max} ${unit}`
  if (max === null) return `≥ ${min} ${unit}`
  return `${min} – ${max} ${unit}`
}

/** Percentage change vs. a previous value; null when there is no baseline. */
export function pctChange(current: number, previous: number): number | null {
  if (!previous) return null
  return Math.round(((current - previous) / previous) * 1000) / 10
}

export const SESSION_STATUS_LABEL: Record<number, string> = {
  0: "Pending",
  1: "In progress",
  2: "Completed",
}

/** `?status=` values the batch report reads from the URL, mapped to session status codes. */
export const SESSION_STATUS_PARAM = {
  pending: 0,
  in_progress: 1,
  completed: 2,
} as const
export type SessionStatusParam = keyof typeof SESSION_STATUS_PARAM

export function parseSessionStatusParam(value: unknown): number | undefined {
  if (typeof value !== "string" || !Object.hasOwn(SESSION_STATUS_PARAM, value)) return undefined
  return SESSION_STATUS_PARAM[value as SessionStatusParam]
}
