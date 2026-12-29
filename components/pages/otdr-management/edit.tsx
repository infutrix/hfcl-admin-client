"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import type { OtdrDevice, OtdrFormData } from "@/lib/schema/otdr.schema"
import { otdrFormSchema } from "@/lib/schema/otdr.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCreateOtdrDevice,
  useOtdrDevice,
  useUpdateOtdrDevice,
} from "@/lib/hooks/use-otdr"
import { usePlants } from "@/lib/hooks/use-plants"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"

type OtdrFormState = Omit<OtdrFormData, "port" | "plant_id"> & {
  port: string
  plant_id: string
}

type PlantOption = {
  id: string
  plant_name: string
}

const EMPTY_FORM: OtdrFormState = {
  device_name: "",
  device_id: "",
  ip_address: "",
  port: "",
  manufacturer: "",
  model: "",
  serial_number: "",
  plant_id: "",
  calibration_due_date: "",
  status: true,
}

function normalizeNumericString(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  if (typeof value === "string") {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? String(parsed) : ""
  }
  return ""
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function normalizePlantOption(value: unknown): PlantOption | null {
  if (!value || typeof value !== "object") return null

  const plant = value as Record<string, unknown>
  const id = normalizeNumericString(plant.id ?? plant.plant_id)
  if (!id) return null

  const name = normalizeText(plant.plant_name ?? plant.name) || `Plant ${id}`
  return { id, plant_name: name }
}

function resolveDevicePlantId(
  device: OtdrDevice,
  plants: Array<{ id: number | string; plant_name: string }>
): string {
  const rawDevice = device as OtdrDevice & {
    plant_id?: number | string
    plantId?: number | string
    plant?: { id?: number | string; plant_name?: string; name?: string } | string
    plant_name?: string
    data?: {
      plant_id?: number | string
      plantId?: number | string
      plant?: { id?: number | string; plant_name?: string; name?: string } | string
      plant_name?: string
    }
  }

  const directId =
    rawDevice.plant_id ??
    rawDevice.plantId ??
    (typeof rawDevice.plant === "object" ? rawDevice.plant?.id : undefined) ??
    rawDevice.data?.plant_id ??
    rawDevice.data?.plantId ??
    (typeof rawDevice.data?.plant === "object" ? rawDevice.data?.plant?.id : undefined)

  if (directId !== undefined && directId !== null && String(directId).length > 0) {
    return String(directId)
  }

  const rawPlantName =
    rawDevice.plant_name ??
    (typeof rawDevice.plant === "object" ? rawDevice.plant?.plant_name : undefined) ??
    (typeof rawDevice.plant === "object" ? rawDevice.plant?.name : undefined) ??
    (typeof rawDevice.plant === "string" ? rawDevice.plant : undefined) ??
    rawDevice.data?.plant_name ??
    (typeof rawDevice.data?.plant === "object" ? rawDevice.data?.plant?.plant_name : undefined) ??
    (typeof rawDevice.data?.plant === "object" ? rawDevice.data?.plant?.name : undefined) ??
    (typeof rawDevice.data?.plant === "string" ? rawDevice.data?.plant : undefined)

  if (!rawPlantName) return ""

  const normalized = rawPlantName.trim().toLowerCase()
  const matched = plants.find((plant) => plant.plant_name.trim().toLowerCase() === normalized)
  return matched ? String(matched.id) : ""
}

export function OtdrFormPage({
  deviceId,
}: {
  deviceId?: string
  initialData?: OtdrDevice | null
}) {
  const router = useRouter()
  const isEditing = !!deviceId
  const {
    data: device,
    isLoading: isDeviceLoading,
    isError: isDeviceError,
    error: deviceError,
  } = useOtdrDevice(isEditing ? deviceId : undefined)

  const { data: plants = [], isLoading: plantsLoading } = usePlants()

  const createOtdrMutation = useCreateOtdrDevice({
    onSuccess: () => router.push("/otdr-management"),
  })
  const updateOtdrMutation = useUpdateOtdrDevice({
    onSuccess: (_updated, variables) => router.push(`/otdr-management/${variables.id}`),
  })

  const [formData, setFormData] = useState<OtdrFormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof OtdrFormData, string>>>({})

  const plantOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: PlantOption[] = []

    for (const plant of plants) {
      const normalized = normalizePlantOption(plant)
      if (!normalized || seen.has(normalized.id)) continue
      seen.add(normalized.id)
      options.push(normalized)
    }

    const selectedId = formData.plant_id || (device ? resolveDevicePlantId(device, plants) : "")
    if (selectedId && !seen.has(selectedId)) {
      seen.add(selectedId)
      const devicePlantName =
        (device as OtdrDevice & { plant?: { plant_name?: string; name?: string } })?.plant?.plant_name ??
        (device as OtdrDevice & { plant?: { plant_name?: string; name?: string } })?.plant?.name ??
        `Plant ${selectedId}`

      options.unshift({
        id: selectedId,
        plant_name: normalizeText(devicePlantName) || `Plant ${selectedId}`,
      })
    }

    return options
  }, [plants, formData.plant_id, device])

  // Pre-fill all fields when editing.
  useEffect(() => {
    if (!isEditing || !device) return

    const resolvedPlantId = resolveDevicePlantId(device, plants)

    setFormData((prev) => ({
      ...prev,
      device_name: device.device_name,
      device_id: device.device_id,
      ip_address: device.ip_address,
      port: normalizeNumericString(device.port),
      manufacturer: device.manufacturer,
      model: device.model,
      serial_number: device.serial_number,
      plant_id: resolvedPlantId || prev.plant_id,
      calibration_due_date: device.calibration_due_date ?? "",
      status: device.status,
    }))
  }, [isEditing, device, plants])

  // In edit mode, once plants are loaded, ensure selected plant id is valid for the current options.
  useEffect(() => {
    if (!isEditing || !device || !plants.length) return

    const resolvedPlantId = resolveDevicePlantId(device, plants)
    if (!resolvedPlantId) return

    const existsInOptions = plants.some((plant) => String(plant.id) === resolvedPlantId)
    if (!existsInOptions) return

    setFormData((prev) => (prev.plant_id === resolvedPlantId ? prev : { ...prev, plant_id: resolvedPlantId }))
  }, [isEditing, device, plants])

  // Set default plant selection in create mode once plants are available
  useEffect(() => {
    if (isEditing || !plantOptions.length) return

    setFormData((prev) => ({
      ...prev,
      plant_id: prev.plant_id === "" ? plantOptions[0].id : prev.plant_id,
    }))
  }, [isEditing, plantOptions])

  function handleFieldChange(field: keyof OtdrFormState, value: string) {
    const nextValue = value
    setFormData((prev) => ({ ...prev, [field]: nextValue }))
    if (errors[field as keyof OtdrFormData]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = otdrFormSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof OtdrFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof OtdrFormData
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    if (isEditing && deviceId) {
      updateOtdrMutation.mutate({ id: deviceId, data: result.data })
    } else {
      createOtdrMutation.mutate(result.data)
    }
  }

  if (isEditing && isDeviceLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading device...</p>
      </div>
    )
  }

  if (isEditing && (isDeviceError || !device)) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isDeviceError ? getErrorMessage(deviceError, "Device not found.") : "Device not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/otdr-management">Back to OTDR Registry</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/otdr-management" className="hover:text-foreground transition-colors">OTDR Registry</Link>
        {isEditing && device && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <Link href={`/otdr-management/${device.id}`} className="hover:text-foreground transition-colors truncate max-w-xs">
              {device.device_name}
            </Link>
          </>
        )}
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium">{isEditing ? "Edit" : "Add Device"}</span>
      </nav>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeftIcon />
        </Button>
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">{isEditing ? "Edit Device" : "Add New Device"}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditing ? `Update details for ${device?.device_name}` : "Fill in the details to register a new OTDR device."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl bg-card shadow-card ring-1 ring-border p-6 space-y-6">
        {/* Row 1: Device Name & Device ID */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="device-name">Device Name <span className="text-destructive">*</span></Label>
            <Input id="device-name" placeholder="e.g. OTDR-P1-01" value={formData.device_name}
              onChange={(e) => handleFieldChange("device_name", e.target.value)} aria-invalid={!!errors.device_name} />
            {errors.device_name && <p className="text-xs text-destructive">{errors.device_name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="device-id">Device ID <span className="text-destructive">*</span></Label>
            <Input id="device-id" placeholder="e.g. EXF-SOL-0001" value={formData.device_id}
              onChange={(e) => handleFieldChange("device_id", e.target.value)} aria-invalid={!!errors.device_id} />
            <p className="text-xs text-muted-foreground">Unique identifier for this device in the system</p>
            {errors.device_id && <p className="text-xs text-destructive">{errors.device_id}</p>}
          </div>
        </div>

        {/* Row 2: IP Address & Port */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="ip-address">IP Address <span className="text-destructive">*</span></Label>
            <Input id="ip-address" placeholder="e.g. 192.168.10.11" value={formData.ip_address}
              onChange={(e) => handleFieldChange("ip_address", e.target.value)} aria-invalid={!!errors.ip_address} />
            {errors.ip_address && <p className="text-xs text-destructive">{errors.ip_address}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="port">Port <span className="text-destructive">*</span></Label>
            <Input id="port" type="number" min={1} max={65535} placeholder="e.g. 5001"
              value={formData.port}
              onChange={(e) => handleFieldChange("port", e.target.value)} aria-invalid={!!errors.port} />
            {errors.port && <p className="text-xs text-destructive">{errors.port}</p>}
          </div>
        </div>

        {/* Row 3: Manufacturer & Model */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="manufacturer">Manufacturer <span className="text-destructive">*</span></Label>
            <Input id="manufacturer" placeholder="e.g. EXFO, VIAVI, Yokogawa" value={formData.manufacturer}
              onChange={(e) => handleFieldChange("manufacturer", e.target.value)} aria-invalid={!!errors.manufacturer} />
            {errors.manufacturer && <p className="text-xs text-destructive">{errors.manufacturer}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="model">Model <span className="text-destructive">*</span></Label>
            <Input id="model" placeholder="e.g. FTB-700v2" value={formData.model}
              onChange={(e) => handleFieldChange("model", e.target.value)} aria-invalid={!!errors.model} />
            {errors.model && <p className="text-xs text-destructive">{errors.model}</p>}
          </div>
        </div>

        {/* Row 4: Serial Number & Plant */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="serial-number">Serial Number <span className="text-destructive">*</span></Label>
            <Input id="serial-number" placeholder="e.g. EX-2023-00101" value={formData.serial_number}
              onChange={(e) => handleFieldChange("serial_number", e.target.value)} aria-invalid={!!errors.serial_number} />
            {errors.serial_number && <p className="text-xs text-destructive">{errors.serial_number}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plant-id">Assigned Plant <span className="text-destructive">*</span></Label>
            {plantsLoading ? (
              <Skeleton className="h-9 w-full" />
            ) : (
              <Select
                key={`plant-${formData.plant_id}-${plantOptions.length}`}
                value={formData.plant_id || undefined}
                onValueChange={(value) => handleFieldChange("plant_id", value)}
              >
                <SelectTrigger id="plant-id" className="w-full" aria-invalid={!!errors.plant_id}>
                  <SelectValue placeholder="Select a plant" />
                </SelectTrigger>
                <SelectContent>
                  {plantOptions.map((plant) => (
                    <SelectItem key={plant.id} value={plant.id}>{plant.plant_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {errors.plant_id && <p className="text-xs text-destructive">{errors.plant_id}</p>}
          </div>
        </div>

        {/* Calibration */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="calibration-due-date">Calibration Due Date</Label>
            <Input id="calibration-due-date" type="date" value={formData.calibration_due_date ?? ""}
              onChange={(e) => handleFieldChange("calibration_due_date", e.target.value)} />
            <p className="text-xs text-muted-foreground">Tracked in the admin panel; not printed on test reports.</p>
          </div>
        </div>

        {/* Row 5: Status */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="status"
                checked={formData.status}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, status: checked === true }))
                }
              />
              <span className="text-sm">
                {formData.status ? "Active" : "Inactive (Maintenance Block)"}
              </span>
            </div>
            {errors.status && <p className="text-xs text-destructive">{errors.status}</p>}
          </div>
        </div>

        <Separator />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={createOtdrMutation.isPending || updateOtdrMutation.isPending}>
            {createOtdrMutation.isPending || updateOtdrMutation.isPending
              ? isEditing
                ? "Saving…"
                : "Registering…"
              : isEditing
                ? "Save Changes"
                : "Register Device"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={createOtdrMutation.isPending || updateOtdrMutation.isPending}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
