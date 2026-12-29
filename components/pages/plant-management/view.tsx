"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"
import {
  ArrowLeftIcon,
  PencilIcon,
  Trash2Icon,
  ChevronRightIcon,
} from "lucide-react"

import type { Plant } from "@/lib/schema/plant.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useDeletePlant, usePlant } from "@/lib/hooks/use-plants"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

// ─── Helpers ─────────────────────────────────────────────────────────────────


function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PlantViewPage({ plantId }: { plantId: string }) {
  const router = useRouter()
  const numericPlantId = Number(plantId)
  const { data: plant, isLoading, isError, error } = usePlant(numericPlantId)
  const deletePlantMutation = useDeletePlant({
    onSuccess: () => {
      router.push("/plant-management")
    },
  })

  if (!Number.isInteger(numericPlantId) || numericPlantId <= 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Invalid plant ID.</p>
        <Button variant="outline" asChild>
          <Link href="/plant-management">Back to Plant Registry</Link>
        </Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading plant details...</p>
      </div>
    )
  }

  if (isError || !plant) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isError ? getErrorMessage(error, "Plant not found.") : "Plant not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/plant-management">Back to Plant Registry</Link>
        </Button>
      </div>
    )
  }

  function handleDelete() {
    if (!plant) return
    toast.warning(`Delete "${plant.plant_name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => deletePlantMutation.mutate(plant.id),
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
          {plant.plant_name}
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
            <h1 className="text-[1.625rem] leading-tight font-semibold">{plant.plant_name}</h1>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">
              {plant.id} · {plant.location}
            </p>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="destructive"
            size="sm"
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
        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            General Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Plant ID" value={String(plant.id)} mono />
            <DetailItem label="Location" value={plant.location} />
            <DetailItem label="Created" value={formatDate(plant.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(plant.modified_at)} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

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
