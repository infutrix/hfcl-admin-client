"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { updateBatchSchema, type Batch, type UpdateBatchPayload } from "@/lib/schema/batch.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useBatch, useUpdateBatch } from "@/lib/hooks/use-batches"
import { usePlants } from "@/lib/hooks/use-plants"
import { useCableTypes } from "@/lib/hooks/use-cable-types"
import { useCableProfiles } from "@/lib/hooks/use-cable-profiles"
import { useCustomers } from "@/lib/hooks/use-customers"
import { useSfgStages } from "@/lib/hooks/use-sfg-stages"
import { useFiberTypes } from "@/lib/hooks/use-fiber-types"
import type { FiberType } from "@/lib/routes/fiber-type.route"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { verifierName } from "@/components/pages/reports/verification"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

type BatchFormState = {
  batch_name: string
  plant_id: string
  sfg_stage_id: string
  cable_type_id: string
  cable_profile_id: string
  fiber_type: string
  customer_id: string
  status: boolean
}

type FormErrors = Partial<Record<keyof UpdateBatchPayload, string>>
type Option = { id: string; label: string }

const OTHER_FIBER_TYPE = "__other__"

const ID_FIELDS = ["plant_id", "sfg_stage_id", "cable_type_id", "cable_profile_id", "customer_id"] as const

const idOf = (ref: { id: number } | null | undefined) => (ref ? String(ref.id) : "")

function buildFormFromBatch(batch: Batch): BatchFormState {
  return {
    batch_name: batch.batch,
    plant_id: idOf(batch.plant),
    sfg_stage_id: idOf(batch.sfg_stage),
    cable_type_id: idOf(batch.cable_type),
    cable_profile_id: idOf(batch.cable_profile),
    fiber_type: batch.fiber_type ?? "",
    customer_id: idOf(batch.customer),
    status: batch.status,
  }
}

/**
 * Only the fields the admin changed. Batches created by testers in the QA app may have no plant,
 * customer, SFG stage, cable type, cable profile or fiber type, so fields left empty are not sent
 * (the API's update takes any subset). A changed field must still be valid: an empty cable
 * profile after picking a new cable type fails validation as "Cable profile is required".
 */
function toChangedPayload(form: BatchFormState, initial: BatchFormState): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (form.batch_name.trim() !== initial.batch_name.trim()) payload.batch_name = form.batch_name
  for (const field of ID_FIELDS) {
    if (form[field] !== initial[field]) payload[field] = Number(form[field])
  }
  if (form.fiber_type.trim() !== initial.fiber_type.trim()) payload.fiber_type = form.fiber_type
  if (form.status !== initial.status) payload.status = form.status
  return payload
}

/** Fiber types grouped by category, keeping the API's order (Single Mode, Multi Mode, ..., Other). */
function groupFiberTypes(types: FiberType[]): { category: string; names: string[] }[] {
  const groups: { category: string; names: string[] }[] = []
  for (const type of types) {
    const group = groups.find((g) => g.category === type.category)
    if (group) group.names.push(type.name)
    else groups.push({ category: type.category, names: [type.name] })
  }
  return groups
}

/** Keeps the batch's current value selectable even if it has since been deactivated or deleted. */
function withCurrent(options: Option[], current: Option | null): Option[] {
  if (!current || !current.id || options.some((o) => o.id === current.id)) return options
  return [current, ...options]
}

function OptionSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  invalid,
  disabled,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  options: Option[]
  placeholder: string
  invalid: boolean
  disabled?: boolean
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

/** Edits a batch. Batches are not created here: testers create them in the QA testing app. */
export function BatchFormPage({ batchId }: { batchId: string }) {
  const { data: batch, isLoading: isBatchLoading, isError: isBatchError, error: batchError } = useBatch(batchId)

  if (isBatchLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading batch...</p>
      </div>
    )
  }

  if (isBatchError || !batch) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isBatchError ? getErrorMessage(batchError, "Batch not found.") : "Batch not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/batches">Back to Batches</Link>
        </Button>
      </div>
    )
  }

  // Keyed so the form starts again from the loaded batch instead of syncing it in an effect.
  return <BatchForm key={batch.id} batchId={batchId} batch={batch} />
}

function BatchForm({ batchId, batch }: { batchId: string; batch: Batch }) {
  const router = useRouter()

  const { data: plants = [] } = usePlants()
  const { data: sfgStages = [] } = useSfgStages()
  const { data: cableTypes = [] } = useCableTypes()
  const { data: cableProfiles = [] } = useCableProfiles()
  const { data: customers = [] } = useCustomers()
  const { data: fiberTypes = [] } = useFiberTypes()

  const updateBatchMutation = useUpdateBatch({
    onSuccess: (_updated, variables) => router.push(`/batches/${variables.id}`),
  })

  const initialForm = useMemo(() => buildFormFromBatch(batch), [batch])
  const [formData, setFormData] = useState<BatchFormState>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  // "Other" is only for typing a new type; the batch's own type is always listed (under "Current" if
  // it isn't in the shared list). A type typed here joins the shared list when the batch is saved.
  const [fiberTypeIsOther, setFiberTypeIsOther] = useState(false)
  const fiberTypeGroups = useMemo(() => groupFiberTypes(fiberTypes), [fiberTypes])
  const currentFiberTypeMissing =
    !!batch.fiber_type && !fiberTypes.some((t) => t.name === batch.fiber_type)

  const plantOptions = useMemo(
    () =>
      withCurrent(
        plants.map((p) => ({ id: String(p.id), label: p.plant_name })),
        batch?.plant ? { id: String(batch.plant.id), label: batch.plant.plant_name } : null
      ),
    [plants, batch]
  )
  const sfgStageOptions = useMemo(
    () =>
      withCurrent(
        sfgStages.filter((s) => s.status).map((s) => ({ id: String(s.id), label: s.name })),
        batch?.sfg_stage ? { id: String(batch.sfg_stage.id), label: batch.sfg_stage.name } : null
      ),
    [sfgStages, batch]
  )
  const cableTypeOptions = useMemo(
    () =>
      withCurrent(
        cableTypes.filter((t) => t.status).map((t) => ({ id: String(t.id), label: t.name })),
        batch?.cable_type ? { id: String(batch.cable_type.id), label: batch.cable_type.name } : null
      ),
    [cableTypes, batch]
  )
  // Only the profiles of the chosen cable type; the server rejects any other combination.
  const cableProfileOptions = useMemo(() => {
    if (!formData.cable_type_id) return []
    const options = cableProfiles
      .filter((p) => p.status && !p.deleted && String(p.cable_type?.id ?? "") === formData.cable_type_id)
      .map((p) => ({ id: String(p.id), label: p.cable_profile_name }))
    const current =
      batch?.cable_profile && idOf(batch.cable_type) === formData.cable_type_id
        ? { id: String(batch.cable_profile.id), label: batch.cable_profile.cable_profile_name }
        : null
    return withCurrent(options, current)
  }, [cableProfiles, batch, formData.cable_type_id])
  const customerOptions = useMemo(
    () =>
      withCurrent(
        customers.filter((c) => c.status && !c.deleted).map((c) => ({ id: String(c.id), label: c.name })),
        batch?.customer ? { id: String(batch.customer.id), label: batch.customer.name } : null
      ),
    [customers, batch]
  )

  // Results saved on the batch so far. The fiber matrix comes from the cable profile, so a new
  // cable type or profile deletes them (after the admin confirms); other changes keep them.
  const testedFibers = batch?.testing?.tested_fibers ?? 0
  const profileChanged =
    !!batch &&
    (formData.cable_type_id !== idOf(batch.cable_type) || formData.cable_profile_id !== idOf(batch.cable_profile))

  function setField<K extends keyof BatchFormState>(field: K, value: BatchFormState[K]) {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      // A profile of another cable type is no longer valid.
      if (field === "cable_type_id" && value !== prev.cable_type_id) next.cable_profile_id = ""
      return next
    })
    if (field in errors) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const result = updateBatchSchema.safeParse(toChangedPayload(formData, initialForm))
    if (!result.success) {
      const fieldErrors: FormErrors = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof UpdateBatchPayload
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }
    if (Object.keys(result.data).length === 0) {
      toast.info("No changes to save.")
      return
    }
    if (testedFibers > 0 && profileChanged) {
      // The server refuses this without reset_test_data, so ask first.
      toast.warning(`Delete ${testedFibers} test result${testedFibers === 1 ? "" : "s"}?`, {
        description:
          "Testing has already started on this batch. Changing the cable type or profile deletes the results " +
          "saved so far, and the tester starts again on the new profile.",
        action: {
          label: "Delete & Save",
          onClick: () => updateBatchMutation.mutate({ id: batchId, data: { ...result.data, reset_test_data: true } }),
        },
        cancel: { label: "Cancel", onClick: () => {} },
      })
      return
    }
    updateBatchMutation.mutate({ id: batchId, data: result.data })
  }

  const isSubmitting = updateBatchMutation.isPending
  const fiberSelectValue = fiberTypeIsOther ? OTHER_FIBER_TYPE : formData.fiber_type

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/batches" className="transition-colors hover:text-foreground">
          Batches
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <Link href={`/batches/${batch.id}`} className="max-w-xs truncate transition-colors hover:text-foreground">
          {batch.batch}
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="font-medium text-foreground">Edit</span>
      </nav>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeftIcon />
        </Button>
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">Edit Batch</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Testers create batches in the QA app, so some fields may still be empty. Fill in or change only what you
            need; fields you leave empty stay as they are.
          </p>
        </div>
      </div>

      {testedFibers > 0 && (
        <Alert variant={profileChanged ? "destructive" : "default"}>
          <TriangleAlertIcon />
          <AlertTitle>Testing has already started on this batch</AlertTitle>
          <AlertDescription>
            {testedFibers} fiber{testedFibers === 1 ? " has" : "s have"} been tested
            {batch?.assigned_to ? ` by ${verifierName(batch.assigned_to)}` : ""}.{" "}
            {profileChanged
              ? "Saving with the new cable type or profile deletes those results, and the tester starts again."
              : "Changing the cable type or cable profile deletes those results. Other changes keep them."}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl bg-card shadow-card ring-1 ring-border p-6">
        <FieldGroup>
          <div className="grid gap-6 md:grid-cols-2">
            <Field data-invalid={!!errors.batch_name}>
              <FieldLabel htmlFor="batch-name">Batch / Drum No.</FieldLabel>
              <Input
                id="batch-name"
                placeholder="e.g. B-2026-0001"
                value={formData.batch_name}
                onChange={(e) => setField("batch_name", e.target.value)}
                aria-invalid={!!errors.batch_name}
              />
              <FieldDescription>The batch number is also the drum number. Testers search by it.</FieldDescription>
              <FieldError>{errors.batch_name}</FieldError>
            </Field>

            <Field data-invalid={!!errors.plant_id}>
              <FieldLabel htmlFor="plant-id">Plant</FieldLabel>
              <OptionSelect
                id="plant-id"
                value={formData.plant_id}
                onChange={(v) => setField("plant_id", v)}
                options={plantOptions}
                placeholder="Select a plant"
                invalid={!!errors.plant_id}
              />
              <FieldError>{errors.plant_id}</FieldError>
            </Field>

            <Field data-invalid={!!errors.sfg_stage_id}>
              <FieldLabel htmlFor="sfg-stage-id">SFG Stage</FieldLabel>
              <OptionSelect
                id="sfg-stage-id"
                value={formData.sfg_stage_id}
                onChange={(v) => setField("sfg_stage_id", v)}
                options={sfgStageOptions}
                placeholder="Select an SFG stage"
                invalid={!!errors.sfg_stage_id}
              />
              <FieldError>{errors.sfg_stage_id}</FieldError>
            </Field>

            <Field data-invalid={!!errors.cable_type_id}>
              <FieldLabel htmlFor="cable-type-id">Cable Type</FieldLabel>
              <OptionSelect
                id="cable-type-id"
                value={formData.cable_type_id}
                onChange={(v) => setField("cable_type_id", v)}
                options={cableTypeOptions}
                placeholder="Select a cable type"
                invalid={!!errors.cable_type_id}
              />
              {testedFibers > 0 && <FieldDescription>Changing this deletes the saved test results.</FieldDescription>}
              <FieldError>{errors.cable_type_id}</FieldError>
            </Field>

            <Field data-invalid={!!errors.cable_profile_id} data-disabled={!formData.cable_type_id}>
              <FieldLabel htmlFor="cable-profile-id">Cable Profile</FieldLabel>
              <OptionSelect
                id="cable-profile-id"
                value={formData.cable_profile_id}
                onChange={(v) => setField("cable_profile_id", v)}
                options={cableProfileOptions}
                placeholder={formData.cable_type_id ? "Select a cable profile" : "Select a cable type first"}
                invalid={!!errors.cable_profile_id}
                disabled={!formData.cable_type_id}
              />
              {formData.cable_type_id && cableProfileOptions.length === 0 && (
                <FieldDescription>No active cable profile uses this cable type.</FieldDescription>
              )}
              {testedFibers > 0 && <FieldDescription>Changing this deletes the saved test results.</FieldDescription>}
              <FieldError>{errors.cable_profile_id}</FieldError>
            </Field>

            <Field data-invalid={!!errors.fiber_type}>
              <FieldLabel htmlFor="fiber-type">Fiber Type</FieldLabel>
              <Select
                value={fiberSelectValue}
                onValueChange={(next) => {
                  setFiberTypeIsOther(next === OTHER_FIBER_TYPE)
                  setField("fiber_type", next === OTHER_FIBER_TYPE ? "" : next)
                }}
              >
                <SelectTrigger id="fiber-type" className="w-full" aria-invalid={!!errors.fiber_type}>
                  <SelectValue placeholder="Select a fiber type" />
                </SelectTrigger>
                <SelectContent>
                  {currentFiberTypeMissing && batch.fiber_type && (
                    <SelectGroup>
                      <SelectLabel>Current</SelectLabel>
                      <SelectItem value={batch.fiber_type}>{batch.fiber_type}</SelectItem>
                    </SelectGroup>
                  )}
                  {fiberTypeGroups.map((group) => (
                    <SelectGroup key={group.category}>
                      <SelectLabel>{group.category}</SelectLabel>
                      {group.names.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectItem value={OTHER_FIBER_TYPE}>Other (type manually)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fiberTypeIsOther && (
                <Input
                  aria-label="Fiber type"
                  placeholder="Type the fiber type"
                  value={formData.fiber_type}
                  maxLength={100}
                  onChange={(e) => setField("fiber_type", e.target.value)}
                  aria-invalid={!!errors.fiber_type}
                />
              )}
              <FieldError>{errors.fiber_type}</FieldError>
            </Field>

            <Field data-invalid={!!errors.customer_id}>
              <FieldLabel htmlFor="customer-id">Customer</FieldLabel>
              <OptionSelect
                id="customer-id"
                value={formData.customer_id}
                onChange={(v) => setField("customer_id", v)}
                options={customerOptions}
                placeholder="Select a customer"
                invalid={!!errors.customer_id}
              />
              <FieldDescription>
                Customer missing?{" "}
                <Link href="/customer-management/add" className="underline underline-offset-4">
                  Add a customer
                </Link>
              </FieldDescription>
              <FieldError>{errors.customer_id}</FieldError>
            </Field>

            <Field orientation="horizontal">
              <Checkbox
                id="status"
                checked={formData.status}
                onCheckedChange={(checked) => setField("status", checked === true)}
              />
              <FieldLabel htmlFor="status" className="font-normal">
                Active (shown to testers)
              </FieldLabel>
            </Field>
          </div>

          <Separator />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
              Cancel
            </Button>
          </div>
        </FieldGroup>
      </form>
    </div>
  )
}
