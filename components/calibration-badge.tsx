import { AlertTriangleIcon, CalendarCheckIcon, CalendarClockIcon, CalendarXIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"

/** Calibration that falls due within this many days is flagged as "due soon". */
export const CALIBRATION_WARNING_DAYS = 30

export type CalibrationState = "overdue" | "due_soon" | "valid" | "not_set"

/** Whole days from today until a YYYY-MM-DD date (negative = past). */
function daysUntil(date: string, today = new Date()): number {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number)
  const due = new Date(y, m - 1, d)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((due.getTime() - start.getTime()) / 86_400_000)
}

export function calibrationState(dueDate: string | null | undefined): CalibrationState {
  if (!dueDate) return "not_set"
  const days = daysUntil(dueDate)
  if (days < 0) return "overdue"
  return days <= CALIBRATION_WARNING_DAYS ? "due_soon" : "valid"
}

/** "19 Mar 2027" */
export function fmtDueDate(dueDate: string | null | undefined): string {
  if (!dueDate) return "–"
  const [y, m, d] = dueDate.slice(0, 10).split("-").map(Number)
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(y, m - 1, d))
}

export function CalibrationBadge({ dueDate }: { dueDate: string | null | undefined }) {
  const state = calibrationState(dueDate)
  if (state === "not_set") {
    return (
      <Badge variant="outline" className="border-dashed border-border text-muted-foreground">
        <CalendarXIcon /> Not set
      </Badge>
    )
  }
  const days = daysUntil(dueDate!)
  if (state === "overdue") {
    return (
      <Badge variant="outline" className="border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400">
        <AlertTriangleIcon /> Overdue by {Math.abs(days)} day{Math.abs(days) === 1 ? "" : "s"}
      </Badge>
    )
  }
  if (state === "due_soon") {
    return (
      <Badge variant="outline" className="border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
        <CalendarClockIcon /> {days === 0 ? "Due today" : `Due in ${days} day${days === 1 ? "" : "s"}`}
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="border-green-600/30 bg-green-500/10 text-green-700 dark:text-green-400">
      <CalendarCheckIcon /> Valid
    </Badge>
  )
}
