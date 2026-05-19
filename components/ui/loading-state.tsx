import { Loader2Icon } from "lucide-react"
import { SectionSkeleton } from "@/components/ui/section-skeleton"

type LoadingStateProps = {
  title?: string
  description?: string
  withSkeleton?: boolean
}

export function LoadingState({
  title = "Loading...",
  description = "Please wait while we fetch data.",
  withSkeleton = true,
}: LoadingStateProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border/60 bg-card px-4 py-6">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" />
          <div>
            <p className="font-medium text-foreground">{title}</p>
            <p>{description}</p>
          </div>
        </div>
      </div>
      {withSkeleton ? <SectionSkeleton /> : null}
    </div>
  )
}
