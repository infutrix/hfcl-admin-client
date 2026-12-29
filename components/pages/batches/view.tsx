"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
  UnlockIcon,
} from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useBatch,
  useDeleteBatch,
  useReleaseBatch,
  useUpdateBatch,
} from "@/lib/hooks/use-batches"
import type { Batch } from "@/lib/schema/batch.schema"
import { verifierName } from "@/components/pages/reports/verification"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { LoadingState } from "@/components/ui/loading-state"
import { Separator } from "@/components/ui/separator"

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

function StatusBadge({ status }: { status: Batch["status"] }) {
  return (
    <Badge
      variant="outline"
      className={
        status
          ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
          : "border-border bg-muted/30 text-muted-foreground"
      }
    >
      {status ? "Active" : "Inactive"}
    </Badge>
  )
}

function DetailItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  )
}

export function BatchViewPage({ batchId }: { batchId: string }) {
  const router = useRouter()
  const { data: batch, isLoading, isError, error, refetch } = useBatch(batchId)
  const updateBatchMutation = useUpdateBatch()
  const releaseBatchMutation = useReleaseBatch()
  const deleteBatchMutation = useDeleteBatch({
    onSuccess: () => {
      router.push("/batches")
    },
  })

  if (isLoading) {
    return <LoadingState title="Loading batch" description="Fetching batch details..." withSkeleton={false} />
  }

  if (isError || !batch) {
    return (
      <div className="space-y-4">
        <ErrorState
          description={isError ? getErrorMessage(error, "We couldn't load batch details.") : "Batch not found."}
          onRetry={() => {
            void refetch()
          }}
        />
        <Button variant="outline" asChild>
          <Link href="/batches">Back to Batches</Link>
        </Button>
      </div>
    )
  }

  const currentBatch = batch

  function handleToggleStatus() {
    updateBatchMutation.mutate({ id: currentBatch.id, data: { status: !currentBatch.status } })
  }

  function handleRelease() {
    toast.warning(`Release "${currentBatch.batch}"?`, {
      description: `${verifierName(currentBatch.assigned_to)} will no longer hold it, and any tester can pick it up. Results already saved are kept.`,
      action: {
        label: "Release",
        onClick: () => releaseBatchMutation.mutate(currentBatch.id),
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  function handleDelete() {
    toast.warning(`Delete "${currentBatch.batch}"?`, {
      description: "It will no longer be offered to testers. Test sessions already run on it are kept.",
      action: {
        label: "Delete",
        onClick: () => deleteBatchMutation.mutate(currentBatch.id),
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/batches" className="transition-colors hover:text-foreground">
          Batches
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="max-w-xs truncate font-medium text-foreground">{currentBatch.batch}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[1.625rem] leading-tight font-semibold">{currentBatch.batch}</h1>
              <StatusBadge status={currentBatch.status} />
            </div>
            <p className="mt-0.5 font-mono text-sm text-muted-foreground">#{currentBatch.id}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {currentBatch.assigned_to && (
            <Button variant="outline" size="sm" onClick={handleRelease} disabled={releaseBatchMutation.isPending}>
              <UnlockIcon />Release
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleToggleStatus}>
            {currentBatch.status ? (
              <>
                <PowerOffIcon />Deactivate
              </>
            ) : (
              <>
                <PowerIcon />Activate
              </>
            )}
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2Icon />Delete
          </Button>
          <Button size="sm" onClick={() => router.push(`/batches/${currentBatch.id}/edit`)}>
            <PencilIcon />Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4 rounded-xl bg-card shadow-card ring-1 ring-border p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Batch Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Batch / Drum No." value={currentBatch.batch} mono />
            {/* Batches created by testers in the QA app may have none of these set yet. */}
            <DetailItem label="Plant" value={currentBatch.plant?.plant_name ?? "-"} />
            <DetailItem label="SFG Stage" value={currentBatch.sfg_stage?.name ?? "-"} />
            <DetailItem label="Cable Type" value={currentBatch.cable_type?.name ?? "-"} />
            <DetailItem label="Cable Profile" value={currentBatch.cable_profile?.cable_profile_name ?? "-"} />
            <DetailItem label="Fiber Type" value={currentBatch.fiber_type || "-"} />
            <DetailItem label="Customer" value={currentBatch.customer?.name ?? "-"} />
            <DetailItem
              label="Testing"
              value={
                (currentBatch.testing?.tested_fibers ?? 0) > 0
                  ? `Started: ${currentBatch.testing?.tested_fibers} fibers tested`
                  : "Not started"
              }
            />
            <DetailItem
              label="Picked By"
              value={
                currentBatch.assigned_to
                  ? `${verifierName(currentBatch.assigned_to)}${
                      currentBatch.assigned_at ? ` · ${formatDate(currentBatch.assigned_at)}` : ""
                    }`
                  : "Not picked up"
              }
            />
          </div>
        </div>

        <div className="space-y-4 rounded-xl bg-card shadow-card ring-1 ring-border p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Audit Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Created" value={formatDate(currentBatch.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(currentBatch.modified_at)} />
            {/* Batches made before batch audit fields existed have no user recorded. */}
            <DetailItem label="Created By" value={verifierName(currentBatch.created_by) ?? "Not recorded"} />
            <DetailItem label="Modified By" value={verifierName(currentBatch.modified_by) ?? "Not recorded"} />
          </div>
        </div>
      </div>

      {!currentBatch.status && (
        <p className="text-xs text-muted-foreground">
          * This batch is currently inactive and may be hidden in dependent workflows.
        </p>
      )}
    </div>
  )
}
