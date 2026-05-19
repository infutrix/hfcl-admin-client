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
} from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useBatch,
  useDeleteBatch,
  useUpdateBatch,
} from "@/lib/hooks/use-batches"
import type { Batch } from "@/lib/schema/batch.schema"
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
          <Link href="/batches">Back to Batch Registry</Link>
        </Button>
      </div>
    )
  }

  const currentBatch = batch

  function handleToggleStatus() {
    updateBatchMutation.mutate({
      id: currentBatch.id,
      data: {
        plant_id: currentBatch.plant.id,
        cable_type_id: currentBatch.cable_type.id,
        cable_profile_id: currentBatch.cable_profile.id,
        customer_id: currentBatch.customer.id,
        batch_name: currentBatch.batch_name,
        batch_code: currentBatch.batch_code,
        drum_number: currentBatch.drum_number,
        fiber_type: currentBatch.fiber_type,
        status: !currentBatch.status,
      },
    })
  }

  function handleDelete() {
    toast.warning(`Delete "${currentBatch.batch_name}"?`, {
      description: "This action cannot be undone.",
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
          Batch Registry
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="max-w-xs truncate font-medium text-foreground">{currentBatch.batch_name}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold">{currentBatch.batch_name}</h1>
              <StatusBadge status={currentBatch.status} />
            </div>
            <p className="mt-0.5 font-mono text-sm text-muted-foreground">#{currentBatch.id}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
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
        <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Batch Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="System ID" value={String(currentBatch.id)} mono />
            <DetailItem label="Batch Name" value={currentBatch.batch_name} />
            <DetailItem label="Batch Code" value={currentBatch.batch_code} mono />
            <DetailItem label="Drum Number" value={currentBatch.drum_number} mono />
            <DetailItem label="Fiber Type" value={currentBatch.fiber_type} />
            <DetailItem label="Plant" value={currentBatch?.plant?.plant_name ?? "Unknown Plant"} />
            <DetailItem label="Cable Type" value={currentBatch?.cable_type?.name ?? "Unknown Cable Type"} />
            <DetailItem label="Cable Profile" value={currentBatch?.cable_profile?.cable_profile_name ?? "Unknown Profile"} />
            <DetailItem label="Customer" value={currentBatch?.customer?.name ?? "Unknown Customer"} />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Audit Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Created" value={formatDate(currentBatch.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(currentBatch.modified_at)} />
            <DetailItem
              label="Created By"
              value={currentBatch.created_by?.id !== undefined ? String(currentBatch.created_by.id) : "N/A"}
              mono
            />
            <DetailItem
              label="Modified By"
              value={currentBatch.modified_by?.id !== undefined ? String(currentBatch.modified_by.id) : "N/A"}
              mono
            />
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
