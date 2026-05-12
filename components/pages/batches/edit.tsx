"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import {
  createBatchSchema,
  type Batch,
  type CreateBatchPayload,
} from "@/lib/schema/batch.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useBatch,
  useCreateBatch,
  useUpdateBatch,
} from "@/lib/hooks/use-batches"
import { usePlants } from "@/lib/hooks/use-plants"
import { useCableTypes } from "@/lib/hooks/use-cable-types"
import { useCableProfiles } from "@/lib/hooks/use-cable-profiles"
import { useCustomers } from "@/lib/hooks/use-customers"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

type BatchFormState = {
  plant_id: string
  cable_type_id: string
  cable_profile_id: string
  customer_id: string
  batch_name: string
  batch_code: string
  drum_number: string
  fiber_type: string
  status: boolean
}

type SelectOption = {
  id: string
  label: string
}

const EMPTY_FORM: BatchFormState = {
  plant_id: "",
  cable_type_id: "",
  cable_profile_id: "",
  customer_id: "",
  batch_name: "",
  batch_code: "",
  drum_number: "",
  fiber_type: "",
  status: true,
}

function buildFormFromBatch(batch: Batch): BatchFormState {
  return {
    plant_id: String(batch.plant.id),
    cable_type_id: String(batch.cable_type.id),
    cable_profile_id: String(batch.cable_profile.id),
    customer_id: String(batch.customer.id),
    batch_name: batch.batch_name,
    batch_code: batch.batch_code,
    drum_number: batch.drum_number,
    fiber_type: batch.fiber_type,
    status: batch.status,
  }
}

function toPayload(formData: BatchFormState): CreateBatchPayload {
  return {
    plant_id: Number(formData.plant_id),
    cable_type_id: Number(formData.cable_type_id),
    cable_profile_id: Number(formData.cable_profile_id),
    customer_id: Number(formData.customer_id),
    batch_name: formData.batch_name.trim(),
    batch_code: formData.batch_code.trim(),
    drum_number: formData.drum_number.trim(),
    fiber_type: formData.fiber_type.trim(),
    status: formData.status,
  }
}

function normalizeNumericString(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return String(value)
  }

  if (typeof value === "string") {
    const parsed = Number(value)
    if (Number.isFinite(parsed) && parsed > 0) {
      return String(parsed)
    }
  }

  return ""
}

export function BatchFormPage({
  batchId,
}: {
  batchId?: string
  initialData?: Batch | null
}) {
  const router = useRouter()
  const isEditing = !!batchId

  const {
    data: batch,
    isLoading: isBatchLoading,
    isError: isBatchError,
    error: batchError,
  } = useBatch(isEditing ? batchId : undefined)

  const { data: plants = [] } = usePlants()
  const { data: cableTypes = [] } = useCableTypes()
  const { data: cableProfiles = [] } = useCableProfiles()
  const { data: customers = [] } = useCustomers()

  const createBatchMutation = useCreateBatch({
    onSuccess: () => router.push("/batches"),
  })
  const updateBatchMutation = useUpdateBatch({
    onSuccess: (_updated, variables) => router.push(`/batches/${variables.id}`),
  })

  const [formData, setFormData] = useState<BatchFormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof CreateBatchPayload, string>>>({})

  const plantOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: SelectOption[] = []

    for (const plant of plants) {
      const id = normalizeNumericString(plant.id)
      if (!id || seen.has(id)) continue
      seen.add(id)
      options.push({ id, label: plant.plant_name })
    }

    if (batch) {
      const currentId = normalizeNumericString(batch.plant.id)
      if (currentId && !seen.has(currentId)) {
        seen.add(currentId)
        options.unshift({ id: currentId, label: batch.plant.plant_name })
      }
    }

    if (formData.plant_id && !seen.has(formData.plant_id)) {
      options.unshift({ id: formData.plant_id, label: batch?.plant.plant_name ?? `Plant ${formData.plant_id}` })
    }

    return options
  }, [plants, batch, formData.plant_id])

  const customerOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: SelectOption[] = []

    for (const customer of customers) {
      const id = normalizeNumericString(customer.id)
      if (!id || seen.has(id)) continue
      seen.add(id)
      options.push({ id, label: customer.name })
    }

    if (batch) {
      const currentId = normalizeNumericString(batch.customer.id)
      if (currentId && !seen.has(currentId)) {
        seen.add(currentId)
        options.unshift({ id: currentId, label: batch.customer.name })
      }
    }

    if (formData.customer_id && !seen.has(formData.customer_id)) {
      options.unshift({ id: formData.customer_id, label: batch?.customer.name ?? `Customer ${formData.customer_id}` })
    }

    return options
  }, [customers, batch, formData.customer_id])

  const cableTypeOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: SelectOption[] = []

    for (const cableType of cableTypes) {
      const id = normalizeNumericString(cableType.id)
      if (!id || seen.has(id)) continue
      seen.add(id)
      options.push({ id, label: cableType.name })
    }

    if (batch) {
      const currentId = normalizeNumericString(batch.cable_type.id)
      if (currentId && !seen.has(currentId)) {
        seen.add(currentId)
        options.unshift({ id: currentId, label: batch.cable_type.name })
      }
    }

    if (formData.cable_type_id && !seen.has(formData.cable_type_id)) {
      options.unshift({
        id: formData.cable_type_id,
        label: batch?.cable_type.name ?? `Cable Type ${formData.cable_type_id}`,
      })
    }

    return options
  }, [cableTypes, batch, formData.cable_type_id])

  const cableProfileOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: SelectOption[] = []

    for (const profile of cableProfiles) {
      const id = normalizeNumericString(profile.id)
      if (!id || seen.has(id)) continue
      seen.add(id)
      options.push({ id, label: profile.cable_profile_name })
    }

    if (batch) {
      const currentId = normalizeNumericString(batch.cable_profile.id)
      if (currentId && !seen.has(currentId)) {
        seen.add(currentId)
        options.unshift({ id: currentId, label: batch.cable_profile.cable_profile_name })
      }
    }

    if (formData.cable_profile_id && !seen.has(formData.cable_profile_id)) {
      options.unshift({
        id: formData.cable_profile_id,
        label: batch?.cable_profile.cable_profile_name ?? `Cable Profile ${formData.cable_profile_id}`,
      })
    }

    return options
  }, [cableProfiles, batch, formData.cable_profile_id])

  useEffect(() => {
    if (!isEditing || !batch) return
    setFormData(buildFormFromBatch(batch))
  }, [isEditing, batch])

  function handleFieldChange(field: keyof BatchFormState, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }))

    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const payload = toPayload(formData)
    const result = createBatchSchema.safeParse(payload)

    if (!result.success) {
      const fieldErrors: Partial<Record<keyof CreateBatchPayload, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof CreateBatchPayload
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    if (isEditing && batchId) {
      updateBatchMutation.mutate({ id: batchId, data: result.data })
    } else {
      createBatchMutation.mutate(result.data)
    }
  }

  if (isEditing && isBatchLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading batch...</p>
      </div>
    )
  }

  if (isEditing && (isBatchError || !batch)) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isBatchError ? getErrorMessage(batchError, "Batch not found.") : "Batch not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/batches">Back to Batch Registry</Link>
        </Button>
      </div>
    )
  }

  const isSubmitting = createBatchMutation.isPending || updateBatchMutation.isPending

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/batches" className="transition-colors hover:text-foreground">
          Batch Registry
        </Link>
        {isEditing && batch && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <Link
              href={`/batches/${batch.id}`}
              className="max-w-xs truncate transition-colors hover:text-foreground"
            >
              {batch.batch_name}
            </Link>
          </>
        )}
        <ChevronRightIcon className="size-3.5" />
        <span className="font-medium text-foreground">{isEditing ? "Edit" : "Add Batch"}</span>
      </nav>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeftIcon />
        </Button>
        <div>
          <h1 className="text-xl font-semibold">{isEditing ? "Edit Batch" : "Add New Batch"}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isEditing
              ? `Update details for ${batch?.batch_name}`
              : "Fill in the details to register a new batch."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border/60 bg-card p-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="batch-name">
              Batch Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="batch-name"
              placeholder="e.g. Batch A"
              value={formData.batch_name}
              onChange={(e) => handleFieldChange("batch_name", e.target.value)}
              aria-invalid={!!errors.batch_name}
            />
            {errors.batch_name && <p className="text-xs text-destructive">{errors.batch_name}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="batch-code">
              Batch Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="batch-code"
              placeholder="e.g. BC101"
              value={formData.batch_code}
              onChange={(e) => handleFieldChange("batch_code", e.target.value)}
              aria-invalid={!!errors.batch_code}
            />
            {errors.batch_code && <p className="text-xs text-destructive">{errors.batch_code}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="drum-number">
              Drum Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="drum-number"
              placeholder="e.g. D-001"
              value={formData.drum_number}
              onChange={(e) => handleFieldChange("drum_number", e.target.value)}
              aria-invalid={!!errors.drum_number}
            />
            {errors.drum_number && <p className="text-xs text-destructive">{errors.drum_number}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fiber-type">
              Fiber Type <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fiber-type"
              placeholder="e.g. Single Mode"
              value={formData.fiber_type}
              onChange={(e) => handleFieldChange("fiber_type", e.target.value)}
              aria-invalid={!!errors.fiber_type}
            />
            {errors.fiber_type && <p className="text-xs text-destructive">{errors.fiber_type}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="plant-id">
              Plant <span className="text-destructive">*</span>
            </Label>
            <Select
              key={`plant-${formData.plant_id}-${plantOptions.length}`}
              value={formData.plant_id}
              onValueChange={(value) => handleFieldChange("plant_id", value)}
            >
              <SelectTrigger id="plant-id" className="w-full" aria-invalid={!!errors.plant_id}>
                <SelectValue placeholder="Select a plant" />
              </SelectTrigger>
              <SelectContent>
                {plantOptions.map((plant) => (
                  <SelectItem key={plant.id} value={plant.id}>
                    {plant.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.plant_id && <p className="text-xs text-destructive">{errors.plant_id}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer-id">
              Customer <span className="text-destructive">*</span>
            </Label>
            <Select
              key={`customer-${formData.customer_id}-${customerOptions.length}`}
              value={formData.customer_id}
              onValueChange={(value) => handleFieldChange("customer_id", value)}
            >
              <SelectTrigger id="customer-id" className="w-full" aria-invalid={!!errors.customer_id}>
                <SelectValue placeholder="Select a customer" />
              </SelectTrigger>
              <SelectContent>
                {customerOptions.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.customer_id && <p className="text-xs text-destructive">{errors.customer_id}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="cable-type-id">
              Cable Type <span className="text-destructive">*</span>
            </Label>
            <Select
              key={`cable-type-${formData.cable_type_id}-${cableTypeOptions.length}`}
              value={formData.cable_type_id}
              onValueChange={(value) => handleFieldChange("cable_type_id", value)}
            >
              <SelectTrigger id="cable-type-id" className="w-full" aria-invalid={!!errors.cable_type_id}>
                <SelectValue placeholder="Select a cable type" />
              </SelectTrigger>
              <SelectContent>
                {cableTypeOptions.map((cableType) => (
                  <SelectItem key={cableType.id} value={cableType.id}>
                    {cableType.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.cable_type_id && <p className="text-xs text-destructive">{errors.cable_type_id}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cable-profile-id">
              Cable Profile <span className="text-destructive">*</span>
            </Label>
            <Select
              key={`cable-profile-${formData.cable_profile_id}-${cableProfileOptions.length}`}
              value={formData.cable_profile_id}
              onValueChange={(value) => handleFieldChange("cable_profile_id", value)}
            >
              <SelectTrigger id="cable-profile-id" className="w-full" aria-invalid={!!errors.cable_profile_id}>
                <SelectValue placeholder="Select a cable profile" />
              </SelectTrigger>
              <SelectContent>
                {cableProfileOptions.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.cable_profile_id && <p className="text-xs text-destructive">{errors.cable_profile_id}</p>}
          </div>
        </div>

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
            <span className="text-sm">{formData.status ? "Active" : "Inactive"}</span>
          </div>
          {errors.status && <p className="text-xs text-destructive">{errors.status}</p>}
        </div>

        <Separator />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? isEditing
                ? "Saving..."
                : "Creating..."
              : isEditing
                ? "Save Changes"
                : "Create Batch"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
