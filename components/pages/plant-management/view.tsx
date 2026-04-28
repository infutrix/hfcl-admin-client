"use client"

import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"
import {
  ArrowLeftIcon,
  PencilIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
  ChevronRightIcon,
} from "lucide-react"

import { usePlants } from "@/lib/context/plant.context"
import type { Plant } from "@/lib/schema/plant.schema"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SHIFT_LABELS: Record<string, string> = {
  single: "Single Shift",
  double: "Double Shift",
  triple: "Triple Shift",
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PlantViewPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { getPlantById, toggleStatus, deletePlant } = usePlants()

  const plant = getPlantById(params.id)

  if (!plant) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Plant not found.</p>
        <Button variant="outline" asChild>
          <Link href="/plant-management">Back to Plant Registry</Link>
        </Button>
      </div>
    )
  }

  function handleToggleStatus() {
    if (!plant) return
    toggleStatus(plant.id)
    const next = plant.status === "active" ? "inactive" : "active"
    toast.success(
      `${plant.name} has been ${next === "active" ? "activated" : "deactivated"}.`
    )
  }

  function handleDelete() {
    if (!plant) return
    if (plant.hasHistoricalRecords) {
      toast.error("Deletion blocked", {
        description: `${plant.name} has historical records and cannot be deleted.`,
      })
      return
    }
    toast.warning(`Delete "${plant.name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => {
          deletePlant(plant.id)
          toast.success(`${plant.name} has been deleted.`)
          router.push("/plant-management")
        },
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link
          href="/plant-management"
          className="hover:text-foreground transition-colors"
        >
          Plant Registry
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium truncate max-w-xs">
          {plant.name}
        </span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => router.back()}
            aria-label="Go back"
          >
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold">{plant.name}</h1>
              <StatusBadge status={plant.status} />
            </div>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">
              {plant.id} · {plant.locationCode}
            </p>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleStatus}
          >
            {plant.status === "active" ? (
              <>
                <PowerOffIcon />
                Deactivate
              </>
            ) : (
              <>
                <PowerIcon />
                Activate
              </>
            )}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={plant.hasHistoricalRecords}
            onClick={handleDelete}
          >
            <Trash2Icon />
            Delete
          </Button>
          <Button
            size="sm"
            onClick={() => router.push(`/plant-management/${plant.id}/edit`)}
          >
            <PencilIcon />
            Edit
          </Button>
        </div>
      </div>

      {/* Details grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* General info card */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            General Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Plant ID" value={plant.id} mono />
            <DetailItem label="Location Code" value={plant.locationCode} mono />
            <DetailItem
              label="Shift Configuration"
              value={SHIFT_LABELS[plant.shiftConfiguration]}
            />
            <DetailItem
              label="Historical Records"
              value={plant.hasHistoricalRecords ? "Yes (protected)" : "No"}
            />
            <DetailItem label="Created" value={formatDate(plant.createdAt)} />
            <DetailItem label="Last Updated" value={formatDate(plant.updatedAt)} />
          </div>
        </div>

        {/* Assigned devices card */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Assigned Devices
            </h2>
            <Badge variant="secondary">{plant.assignedDevices.length}</Badge>
          </div>
          <Separator />
          {plant.assignedDevices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No devices assigned.</p>
          ) : (
            <div className="space-y-2">
              {plant.assignedDevices.map((device) => (
                <div
                  key={device.id}
                  className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/30 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{device.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {device.id}
                    </p>
                  </div>
                  <Badge variant="secondary" className="ml-3 shrink-0 text-xs">
                    {device.type}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {plant.hasHistoricalRecords && (
        <p className="text-xs text-muted-foreground">
          * This plant has historical records. Deletion is permanently blocked to
          preserve data integrity.
        </p>
      )}
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Plant["status"] }) {
  return (
    <Badge
      variant="outline"
      className={
        status === "active"
          ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
          : "border-border bg-muted/30 text-muted-foreground"
      }
    >
      {status === "active" ? "Active" : "Inactive"}
    </Badge>
  )
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>
        {value}
      </span>
    </div>
  )
}
