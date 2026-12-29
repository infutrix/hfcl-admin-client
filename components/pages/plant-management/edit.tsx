"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import type { PlantFormData } from "@/lib/schema/plant.schema"
import type { Plant } from "@/lib/schema/plant.schema"
import { plantFormSchema } from "@/lib/schema/plant.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useCreatePlant, usePlant, useUpdatePlant } from "@/lib/hooks/use-plants"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_FORM: PlantFormData = {
  plant_name: "",
  location: "",
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Handles both Add (/plant-management/add) and Edit (/plant-management/[id]/edit).
 * Detects mode from the presence of `params.id`.
 */
export function PlantFormPage({
  plantId,
}: {
  plantId?: string
  initialData?: Plant | null
}) {
  const router = useRouter()

  const isEditing = !!plantId
  const numericPlantId = plantId ? Number(plantId) : undefined
  const hasValidPlantId = Number.isInteger(numericPlantId) && (numericPlantId as number) > 0
  const {
    data: plant,
    isLoading: isPlantLoading,
    isError: isPlantError,
    error: plantError,
  } = usePlant(isEditing ? numericPlantId : undefined)

  const createPlantMutation = useCreatePlant({
    onSuccess: () => {
      router.push("/plant-management")
    },
  })
  const updatePlantMutation = useUpdatePlant({
    onSuccess: (_updated, variables) => {
      router.push(`/plant-management/${variables.id}`)
    },
  })

  const [formData, setFormData] = useState<PlantFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof PlantFormData, string>>>({})

  useEffect(() => {
    if (!plant) return
    setFormData({
      plant_name: plant.plant_name,
      location: plant.location,
    })
  }, [plant])

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleFieldChange(field: keyof PlantFormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = plantFormSchema.safeParse(formData)

    if (!result.success) {
      const fieldErrors: Partial<Record<keyof PlantFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof PlantFormData
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = issue.message
        }
      }
      setErrors(fieldErrors)
      return
    }

    if (isEditing && numericPlantId) {
      updatePlantMutation.mutate({ id: numericPlantId, data: result.data })
    } else {
      createPlantMutation.mutate(result.data)
    }
  }

  // ── Not found guard (edit mode only) ────────────────────────────────────────

  if (isEditing && !hasValidPlantId) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Invalid plant ID.</p>
        <Button variant="outline" asChild>
          <Link href="/plant-management">Back to Plant Registry</Link>
        </Button>
      </div>
    )
  }

  if (isEditing && isPlantLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading plant details...</p>
      </div>
    )
  }

  if (isEditing && (isPlantError || !plant)) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isPlantError ? getErrorMessage(plantError, "Plant not found.") : "Plant not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/plant-management">Back to Plant Registry</Link>
        </Button>
      </div>
    )
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link
          href="/plant-management"
          className="hover:text-foreground transition-colors"
        >
          Plant Registry
        </Link>
        {isEditing && plant && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <Link
              href={`/plant-management/${plant.id}`}
              className="hover:text-foreground transition-colors truncate max-w-xs"
            >
              {plant.plant_name}
            </Link>
          </>
        )}
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium">
          {isEditing ? "Edit" : "Add Plant"}
        </span>
      </nav>

      {/* Header */}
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
          <h1 className="text-[1.625rem] leading-tight font-semibold">
            {isEditing ? "Edit Plant" : "Add New Plant"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditing
              ? `Update details for ${plant?.plant_name}`
              : "Fill in the details to register a new plant."}
          </p>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-card shadow-card ring-1 ring-border p-6 space-y-6"
      >
        {/* Plant Name */}
        <div className="space-y-1.5">
          <Label htmlFor="plant-name">
            Plant Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="plant-name"
            placeholder="e.g. Solan Manufacturing Unit"
            value={formData.plant_name}
            onChange={(e) => handleFieldChange("plant_name", e.target.value)}
            aria-invalid={!!errors.plant_name}
          />
          {errors.plant_name && (
            <p className="text-xs text-destructive">{errors.plant_name}</p>
          )}
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <Label htmlFor="location">
            Location <span className="text-destructive">*</span>
          </Label>
          <Input
            id="location"
            placeholder="e.g. Mumbai"
            value={formData.location}
            onChange={(e) => handleFieldChange("location", e.target.value)}
            aria-invalid={!!errors.location}
          />
          {errors.location && (
            <p className="text-xs text-destructive">{errors.location}</p>
          )}
        </div>

        {/* Actions */}
        <Separator />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={createPlantMutation.isPending || updatePlantMutation.isPending}>
            {isEditing ? "Save Changes" : "Create Plant"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={createPlantMutation.isPending || updatePlantMutation.isPending}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
