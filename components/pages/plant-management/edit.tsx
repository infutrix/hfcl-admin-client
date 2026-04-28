"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import type { ShiftConfiguration } from "@/lib/schema/plant.schema"
import type { PlantFormData } from "@/lib/schema/plant.schema"
import { plantFormSchema } from "@/lib/schema/plant.schema"
import { AVAILABLE_DEVICES } from "@/lib/data/plants"
import { usePlants } from "@/lib/context/plant.context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"

// ─── Constants ────────────────────────────────────────────────────────────────

const SHIFT_OPTIONS: { value: ShiftConfiguration; label: string }[] = [
  { value: "single", label: "Single Shift (1 shift / day)" },
  { value: "double", label: "Double Shift (2 shifts / day)" },
  { value: "triple", label: "Triple Shift (3 shifts / day)" },
]

const EMPTY_FORM: PlantFormData = {
  name: "",
  locationCode: "",
  shiftConfiguration: "single",
  assignedDeviceIds: [],
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Handles both Add (/plant-management/add) and Edit (/plant-management/[id]/edit).
 * Detects mode from the presence of `params.id`.
 */
export function PlantFormPage() {
  const params = useParams<{ id?: string }>()
  const router = useRouter()
  const { getPlantById, createPlant, updatePlant } = usePlants()

  const plantId = params?.id
  const plant = plantId ? getPlantById(plantId) : null
  const isEditing = !!plant

  const [formData, setFormData] = useState<PlantFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof PlantFormData, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Pre-populate when editing
  useEffect(() => {
    if (plant) {
      setFormData({
        name: plant.name,
        locationCode: plant.locationCode,
        shiftConfiguration: plant.shiftConfiguration,
        assignedDeviceIds: plant.assignedDevices.map((d) => d.id),
      })
    } else {
      setFormData(EMPTY_FORM)
    }
    setErrors({})
  }, [plant])

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleDeviceToggle(deviceId: string, checked: boolean) {
    setFormData((prev) => ({
      ...prev,
      assignedDeviceIds: checked
        ? [...prev.assignedDeviceIds, deviceId]
        : prev.assignedDeviceIds.filter((id) => id !== deviceId),
    }))
    if (errors.assignedDeviceIds) {
      setErrors((prev) => ({ ...prev, assignedDeviceIds: undefined }))
    }
  }

  function handleFieldChange(field: keyof PlantFormData, value: string) {
    const next = field === "locationCode" ? value.toUpperCase() : value
    setFormData((prev) => ({ ...prev, [field]: next }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)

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
      setIsSubmitting(false)
      return
    }

    if (isEditing && plantId) {
      updatePlant(plantId, result.data)
      toast.success("Plant updated successfully.")
      router.push(`/plant-management/${plantId}`)
    } else {
      const newPlant = createPlant(result.data)
      toast.success(`Plant "${newPlant.name}" created with ID ${newPlant.id}.`)
      router.push("/plant-management")
    }

    setIsSubmitting(false)
  }

  // ── Not found guard (edit mode only) ────────────────────────────────────────

  if (plantId && !plant) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Plant not found.</p>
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
              {plant.name}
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
          <h1 className="text-xl font-semibold">
            {isEditing ? "Edit Plant" : "Add New Plant"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditing
              ? `Update details for ${plant?.name}`
              : "Fill in the details to register a new plant."}
          </p>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border/60 bg-card p-6 space-y-6"
      >
        {/* Plant Name */}
        <div className="space-y-1.5">
          <Label htmlFor="plant-name">
            Plant Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="plant-name"
            placeholder="e.g. Solan Manufacturing Unit"
            value={formData.name}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            aria-invalid={!!errors.name}
          />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name}</p>
          )}
        </div>

        {/* Location Code */}
        <div className="space-y-1.5">
          <Label htmlFor="location-code">
            Location Code <span className="text-destructive">*</span>
          </Label>
          <Input
            id="location-code"
            placeholder="e.g. SOL-MFG-01"
            value={formData.locationCode}
            onChange={(e) => handleFieldChange("locationCode", e.target.value)}
            aria-invalid={!!errors.locationCode}
          />
          <p className="text-xs text-muted-foreground">
            Uppercase letters, numbers, and hyphens only
          </p>
          {errors.locationCode && (
            <p className="text-xs text-destructive">{errors.locationCode}</p>
          )}
        </div>

        {/* Shift Configuration */}
        <div className="space-y-1.5">
          <Label htmlFor="shift-config">
            Shift Configuration <span className="text-destructive">*</span>
          </Label>
          <Select
            value={formData.shiftConfiguration}
            onValueChange={(value) =>
              handleFieldChange("shiftConfiguration", value)
            }
          >
            <SelectTrigger
              id="shift-config"
              className="w-full"
              aria-invalid={!!errors.shiftConfiguration}
            >
              <SelectValue placeholder="Select shift configuration" />
            </SelectTrigger>
            <SelectContent>
              {SHIFT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.shiftConfiguration && (
            <p className="text-xs text-destructive">
              {errors.shiftConfiguration}
            </p>
          )}
        </div>

        <Separator />

        {/* Assigned Devices */}
        <div className="space-y-3">
          <div>
            <Label>
              Assigned Devices <span className="text-destructive">*</span>
            </Label>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select all devices to be monitored at this plant
            </p>
          </div>
          {errors.assignedDeviceIds && (
            <p className="text-xs text-destructive">
              {errors.assignedDeviceIds}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {AVAILABLE_DEVICES.map((device) => {
              const isChecked = formData.assignedDeviceIds.includes(device.id)
              return (
                <label
                  key={device.id}
                  className="flex items-center gap-3 rounded-lg border border-border/50 bg-muted/20 px-3 py-2.5 cursor-pointer hover:bg-muted/40 transition-colors"
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={(checked) =>
                      handleDeviceToggle(device.id, !!checked)
                    }
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight">
                      {device.name}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {device.id} · {device.type}
                    </p>
                  </div>
                </label>
              )
            })}
          </div>
        </div>

        {/* Actions */}
        <Separator />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isEditing ? "Save Changes" : "Create Plant"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
