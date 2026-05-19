import { AlertTriangleIcon } from "lucide-react"
import { RetryButton } from "@/components/ui/retry-button"

type ErrorStateProps = {
  title?: string
  description?: string
  onRetry?: () => void
}

export function ErrorState({
  title = "We couldn't load this section right now.",
  description = "Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-8">
      <div className="flex items-start gap-3">
        <AlertTriangleIcon className="mt-0.5 size-5 text-destructive" />
        <div className="space-y-2">
          <p className="text-sm font-medium text-destructive">{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
          {onRetry ? <RetryButton onRetry={onRetry} label="Retry" /> : null}
        </div>
      </div>
    </div>
  )
}
