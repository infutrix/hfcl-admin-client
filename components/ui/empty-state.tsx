import type { ReactNode } from "react"

type EmptyStateProps = {
  title?: string
  description?: string
  action?: ReactNode
}

export function EmptyState({
  title = "No data available",
  description = "There is nothing to show here yet.",
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
      <p className="text-base font-medium text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-4 flex items-center justify-center">{action}</div> : null}
    </div>
  )
}
