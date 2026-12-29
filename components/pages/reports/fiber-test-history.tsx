"use client"

import { ImageOffIcon } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ErrorState } from "@/components/ui/error-state"
import { LoadingState } from "@/components/ui/loading-state"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useFiberTestHistory } from "@/lib/hooks/use-reports"
import { fmtDateTime } from "@/lib/reports/format"
import ReportsRoute from "@/lib/routes/reports.route"
import type { FiberTestHistory, ReadingStatus } from "@/lib/schema/reports.schema"
import { cn } from "@/lib/utils"
import { READING_CELL_CLASS, ResultBadge } from "./shared"

type FiberTest = FiberTestHistory["tests"][number]

/** Prediction fields the AI server returns, per cable type (IBR, FLAT_RIBBON, MULTI_TUBE). */
const PREDICTION_LABELS: [key: string, label: string][] = [
  ["strand", "Strand"],
  ["tube_color", "Tube"],
  ["fiber", "Fiber"],
  ["fiber_color", "Fiber"],
]

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null
}

function confidenceText(value: unknown): string {
  return typeof value === "number" ? ` · ${(value * 100).toFixed(1)}%` : ""
}

function AiPrediction({ response, isBackfilled }: { response: unknown; isBackfilled: boolean }) {
  const data = asRecord(response)
  if (!data) {
    // Manual mode saves no AI reading; reconstructed attempts never had one stored.
    return (
      <p className="text-xs text-muted-foreground">
        {isBackfilled
          ? "No AI response stored for this test."
          : "Manual mode test - fiber picked by the tester, no AI reading."}
      </p>
    )
  }

  const colors = PREDICTION_LABELS.flatMap(([key, label]) => {
    const part = asRecord(data[key])
    return part && typeof part.color === "string" ? [{ label, color: part.color, confidence: part.confidence }] : []
  })
  const ribbon = asRecord(data.ribbon)
  const markings = ribbon?.markings ?? ribbon?.markings_score
  const pattern = asRecord(data.fiber_markings)?.pattern_id
  const validation = asRecord(data.validation)
  const validationFailed = typeof validation?.status === "string" && validation.status !== "success"

  return (
    <div className="space-y-2 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {colors.map((c) => (
          <div key={c.label} className="contents">
            <dt className="text-muted-foreground">{c.label}</dt>
            <dd className="font-medium">
              {c.color}
              <span className="font-normal text-muted-foreground">{confidenceText(c.confidence)}</span>
            </dd>
          </div>
        ))}
        {markings !== undefined && (
          <>
            <dt className="text-muted-foreground">Ribbon markings</dt>
            <dd className="font-medium">{String(markings)}</dd>
          </>
        )}
        {pattern !== undefined && (
          <>
            <dt className="text-muted-foreground">Marking pattern</dt>
            <dd className="font-medium">{String(pattern)}</dd>
          </>
        )}
      </dl>
      {validation && (
        <p className={cn("rounded-md px-2 py-1 text-xs", validationFailed ? "bg-red-500/10 text-red-700 dark:text-red-400" : "bg-green-500/10 text-green-700 dark:text-green-400")}>
          Validation {String(validation.status ?? "–")}
          {typeof validation.error === "string" && validation.error ? `: ${validation.error}` : ""}
        </p>
      )}
      <details className="text-xs">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Raw AI response</summary>
        <pre className="mt-1 max-h-48 overflow-auto rounded-md bg-muted/50 p-2 font-mono text-[11px]">
          {JSON.stringify(response, null, 2)}
        </pre>
      </details>
    </div>
  )
}

function readingStatus(inRange: boolean | null): ReadingStatus {
  return inRange === null ? "no_limit" : inRange ? "in_range" : "out_of_range"
}

function TestCard({ test }: { test: FiberTest }) {
  const imageUrl = ReportsRoute.testImageUrl(test.id)
  return (
    <li className="grid gap-4 rounded-xl border border-border/60 p-4 md:grid-cols-[240px_1fr]">
      {test.has_image ? (
        <a href={imageUrl} target="_blank" rel="noreferrer" title="Open full-size photo" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element -- authenticated proxy URL, not optimisable */}
          <img
            src={imageUrl}
            alt={`Fiber photo for test attempt ${test.attempt}`}
            loading="lazy"
            className="aspect-[4/3] w-full rounded-lg border border-border/60 bg-muted object-contain"
          />
        </a>
      ) : (
        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-muted-foreground">
          <ImageOffIcon className="size-5" />
          No photo stored
        </div>
      )}

      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ResultBadge result={test.result} />
          <span className="text-sm font-medium">Attempt {test.attempt}</span>
          <span className="text-xs text-muted-foreground">
            {fmtDateTime(test.tested_at)} · {test.tested_by}
            {test.is_backfilled ? " · reconstructed" : ""}
          </span>
        </div>

        {test.readings.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {test.readings.map((r) => (
              <span
                key={r.wavelength_nm}
                title={r.min !== null || r.max !== null ? `Limit ${r.min ?? "–"} – ${r.max ?? "–"}` : "No limit configured"}
                className={cn("rounded px-2 py-1 font-mono text-xs tabular-nums", READING_CELL_CLASS[readingStatus(r.in_range)])}
              >
                {r.wavelength_nm} nm: {r.value ?? "—"}
              </span>
            ))}
          </div>
        )}

        <AiPrediction response={test.ai_response} isBackfilled={test.is_backfilled} />
      </div>
    </li>
  )
}

/** Every test of one fiber with the photo the AI judged, so its colour call can be checked by eye. */
export function FiberTestHistoryDialog({ fiberId, onClose }: { fiberId: number | null; onClose: () => void }) {
  const { data, isLoading, isError, error, refetch } = useFiberTestHistory(fiberId)

  return (
    <Dialog open={fiberId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Fiber {data?.fiber.fiber_number ?? ""} test history</DialogTitle>
          <DialogDescription>
            {data?.fiber.attributes.length
              ? data.fiber.attributes.map((a) => `${a.name}: ${a.value || "–"}`).join(" · ")
              : "Photo and AI response for every test, newest first"}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <LoadingState title="Loading tests" description="Fetching photos and AI responses..." />
        ) : isError || !data ? (
          <ErrorState description={getErrorMessage(error, "We couldn't load this fiber's tests.")} onRetry={() => void refetch()} />
        ) : data.tests.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No tests recorded for this fiber yet.</p>
        ) : (
          <ul className="space-y-3">
            {data.tests.map((test) => (
              <TestCard key={test.id} test={test} />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
