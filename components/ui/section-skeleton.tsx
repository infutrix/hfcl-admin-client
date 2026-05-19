import { Skeleton } from "@/components/ui/skeleton"

type SectionSkeletonProps = {
  rows?: number
}

export function SectionSkeleton({ rows = 5 }: SectionSkeletonProps) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4">
      <div className="space-y-3">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-4 w-64" />
        <div className="space-y-2 pt-2">
          {Array.from({ length: rows }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
