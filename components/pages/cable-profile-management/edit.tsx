"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { z } from "zod"

import {
  cableProfileCreateSchema,
  cableProfileUpdateSchema,
  type CableProfileColor,
  type CableProfile,
  type CableProfileCreatePayload,
  type CableProfileUpdatePayload,
  type CableProfileWavelengthConfig,
  type CableProfileWavelengthConfigRecord,
} from "@/lib/schema/cable-profile.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCableProfile,
  useCableProfileColors,
  useCreateCableProfile,
  useUpdateCableProfile,
} from "@/lib/hooks/use-cable-profiles"
import { useCableTypes } from "@/lib/hooks/use-cable-types"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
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
import {
  emptyStructure,
  layoutForCableTypeName,
  StructureEditor,
  structureFromColorProfile,
  suggestProfileKey,
  toStructurePayload,
  validateStructureInput,
  type StructureErrors,
  type StructureInput,
} from "./structure-editor"

/** One editable wavelength row of the profile; `key` only keeps React rows stable. */
type WavelengthConfigInput = {
  key: string
  wavelength: string
  gri: string
  minAttenuation: string
  maxAttenuation: string
  unit: string
}

type CableProfileFormState = {
  cable_profile_name: string
  profile_key_value: string
  cable_type_id: string
  structure: StructureInput
  wavelength_configs: WavelengthConfigInput[]
  status: boolean
}

const DEFAULT_ATTENUATION_UNIT = "dB/km"

let wavelengthRowCounter = 0

function emptyWavelengthConfig(): WavelengthConfigInput {
  wavelengthRowCounter += 1
  return {
    key: `wavelength-${wavelengthRowCounter}`,
    wavelength: "",
    gri: "",
    minAttenuation: "",
    maxAttenuation: "",
    unit: DEFAULT_ATTENUATION_UNIT,
  }
}

const EMPTY_FORM: CableProfileFormState = {
  cable_profile_name: "",
  profile_key_value: "",
  cable_type_id: "",
  structure: emptyStructure(),
  wavelength_configs: [emptyWavelengthConfig()],
  status: true,
}

/** "0.300" -> "0.3"; empty for null/blank. */
function formatDecimal(value: number | string | null | undefined): string {
  if (value === null || value === undefined || String(value).trim() === "") return ""
  const parsed = Number(value)
  return Number.isFinite(parsed) ? String(parsed) : String(value)
}

/**
 * Rows saved before wavelengths became per-profile may still be linked to the old global list
 * and leave gri/limits empty; those values are shown here so saving keeps them on the profile.
 */
function toWavelengthConfigInput(config: CableProfileWavelengthConfigRecord): WavelengthConfigInput {
  const legacy = config.cable_wavelength ?? null
  const gri = formatDecimal(config.gri)
  return {
    ...emptyWavelengthConfig(),
    wavelength: formatDecimal(config.wavelength || legacy?.value),
    gri: gri && Number(gri) !== 0 ? gri : formatDecimal(legacy?.gri ?? config.gri),
    minAttenuation: formatDecimal(config.min_attenuation ?? legacy?.min_attenuation),
    maxAttenuation: formatDecimal(config.max_attenuation ?? legacy?.max_attenuation),
    unit: config.unit || legacy?.unit || DEFAULT_ATTENUATION_UNIT,
  }
}

function toFormState(profile: CableProfile): CableProfileFormState {
  const rawProfile = profile as CableProfile & {
    profile_key_value?: string
    colorProfile?: CableProfileColor
    data?: {
      profile_key_value?: string
      cable_type_id?: number | string
      cableTypeId?: number | string
      cable_type?: { id?: number | string; name?: string } | string
      cableType?: { id?: number | string; name?: string } | string
      cable_type_name?: string
      cableTypeName?: string
      colorProfile?: CableProfileColor
    }
    cable_type_id?: number | string
    cableTypeId?: number | string
    cable_type?: { id?: number | string; name?: string } | string
    cableType?: { id?: number | string; name?: string } | string
    cable_type_name?: string
    cableTypeName?: string
  }

  const profileCableTypeId =
    profile.cable_type?.id ??
    rawProfile.cable_type_id ??
    rawProfile.cableTypeId ??
    (typeof rawProfile.cable_type === "object" ? rawProfile.cable_type?.id : undefined) ??
    (typeof rawProfile.cableType === "object" ? rawProfile.cableType?.id : undefined) ??
    rawProfile.data?.cable_type_id ??
    rawProfile.data?.cableTypeId ??
    (typeof rawProfile.data?.cable_type === "object" ? rawProfile.data?.cable_type?.id : undefined) ??
    (typeof rawProfile.data?.cableType === "object" ? rawProfile.data?.cableType?.id : undefined) ??
    ""

  const profileWavelengthConfigs = profile.wavelength_configs ?? []
  const profileColorProfile = rawProfile.colorProfile ?? rawProfile.data?.colorProfile

  return {
    cable_profile_name: profile.cable_profile_name,
    profile_key_value: rawProfile.profile_key_value ?? rawProfile.data?.profile_key_value ?? profile.cable_profile_name,
    cable_type_id: String(profileCableTypeId),
    structure: profileColorProfile ? structureFromColorProfile(profileColorProfile) : emptyStructure(),
    wavelength_configs: profileWavelengthConfigs.length
      ? profileWavelengthConfigs.map(toWavelengthConfigInput)
      : [emptyWavelengthConfig()],
    status: profile.status,
  }
}

function resolveProfileCableTypeId(
  profile: CableProfile,
  cableTypes: Array<{ id: number | string; name: string }>
): string {
  const rawProfile = profile as CableProfile & {
    data?: {
      cable_type_id?: number | string
      cableTypeId?: number | string
      cable_type?: { id?: number | string; name?: string } | string
      cableType?: { id?: number | string; name?: string } | string
      cable_type_name?: string
      cableTypeName?: string
    }
    cable_type_id?: number | string
    cableTypeId?: number | string
    cable_type?: { id?: number | string; name?: string } | string
    cableType?: { id?: number | string; name?: string } | string
    cable_type_name?: string
    cableTypeName?: string
  }

  const directId =
    profile.cable_type?.id ??
    rawProfile.cable_type_id ??
    rawProfile.cableTypeId ??
    (typeof rawProfile.cable_type === "object" ? rawProfile.cable_type?.id : undefined) ??
    (typeof rawProfile.cableType === "object" ? rawProfile.cableType?.id : undefined) ??
    rawProfile.data?.cable_type_id ??
    rawProfile.data?.cableTypeId ??
    (typeof rawProfile.data?.cable_type === "object" ? rawProfile.data?.cable_type?.id : undefined) ??
    (typeof rawProfile.data?.cableType === "object" ? rawProfile.data?.cableType?.id : undefined)

  if (directId !== undefined && directId !== null && String(directId).length > 0) {
    return String(directId)
  }

  const rawTypeName =
    rawProfile.cable_type_name ??
    rawProfile.cableTypeName ??
    (typeof rawProfile.cable_type === "object" ? rawProfile.cable_type?.name : undefined) ??
    (typeof rawProfile.cableType === "object" ? rawProfile.cableType?.name : undefined) ??
    rawProfile.data?.cable_type_name ??
    rawProfile.data?.cableTypeName ??
    (typeof rawProfile.data?.cable_type === "object" ? rawProfile.data?.cable_type?.name : undefined) ??
    (typeof rawProfile.data?.cableType === "object" ? rawProfile.data?.cableType?.name : undefined) ??
    (typeof rawProfile.cable_type === "string" ? rawProfile.cable_type : undefined) ??
    (typeof rawProfile.cableType === "string" ? rawProfile.cableType : undefined) ??
    (typeof rawProfile.data?.cable_type === "string" ? rawProfile.data?.cable_type : undefined) ??
    (typeof rawProfile.data?.cableType === "string" ? rawProfile.data?.cableType : undefined)

  if (!rawTypeName) return ""

  const normalized = rawTypeName.trim().toLowerCase()
  const matched = cableTypes.find((type) => type.name.trim().toLowerCase() === normalized)
  return matched ? String(matched.id) : ""
}

function normalizeTypeName(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
}

function parseNumber(value: string): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function toOptionalNumber(value: string): number | null {
  const trimmed = value.trim()
  return trimmed === "" ? null : Number(trimmed)
}

function mapWavelengthConfigs(wavelengthConfigs: WavelengthConfigInput[]): CableProfileWavelengthConfig[] {
  return wavelengthConfigs.map((config) => ({
    wavelength: Number(config.wavelength.trim()),
    gri: Number(config.gri.trim()),
    minAttenuation: Number(config.minAttenuation.trim()),
    maxAttenuation: Number(config.maxAttenuation.trim()),
    unit: config.unit.trim() || DEFAULT_ATTENUATION_UNIT,
  }))
}

/** "Start from" value for a profile not based on a built-in template. */
const CUSTOM_START = "__custom__"

type WavelengthFieldName = Exclude<keyof WavelengthConfigInput, "key">

const WAVELENGTH_FIELDS: Array<{
  name: WavelengthFieldName
  label: string
  required?: boolean
  type: "number" | "text"
  step?: string
  inputMode: "numeric" | "decimal" | "text"
  placeholder: string
}> = [
  { name: "wavelength", label: "Wavelength (nm)", required: true, type: "number", step: "1", inputMode: "numeric", placeholder: "1310" },
  { name: "gri", label: "IOR", required: true, type: "number", step: "0.0001", inputMode: "decimal", placeholder: "1.4670" },
  { name: "minAttenuation", label: "Min Attn", required: true, type: "number", step: "0.001", inputMode: "decimal", placeholder: "0.300" },
  { name: "maxAttenuation", label: "Max Attn", required: true, type: "number", step: "0.001", inputMode: "decimal", placeholder: "0.400" },
  { name: "unit", label: "Unit", required: true, type: "text", inputMode: "text", placeholder: DEFAULT_ATTENUATION_UNIT },
]

function decimalInRange(value: string, max: number): boolean {
  const parsed = Number(value)
  return value !== "" && Number.isFinite(parsed) && parsed >= 0 && parsed <= max
}

const attenuationSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((value) => decimalInRange(value, 99.999), `${label} must be a number from 0 to 99.999.`)

const wavelengthConfigInputValidationSchema = z
  .object({
    key: z.string(),
    wavelength: z
      .string()
      .trim()
      .min(1, "Wavelength is required.")
      .refine((value) => /^\d+$/.test(value) && Number(value) > 0, "Enter the wavelength in whole nm, e.g. 1310."),
    gri: z
      .string()
      .trim()
      .min(1, "IOR is required.")
      .refine((value) => decimalInRange(value, 99.9999), "IOR must be a number from 0 to 99.9999."),
    minAttenuation: attenuationSchema("Min attenuation"),
    maxAttenuation: attenuationSchema("Max attenuation"),
    unit: z.string().trim().min(1, "Unit is required.").max(10, "Unit must be at most 10 characters."),
  })
  .superRefine((config, ctx) => {
    const min = toOptionalNumber(config.minAttenuation)
    const max = toOptionalNumber(config.maxAttenuation)
    if (min !== null && max !== null && Number.isFinite(min) && Number.isFinite(max) && min > max) {
      ctx.addIssue({
        code: "custom",
        message: "Max attenuation must not be below min attenuation.",
        path: ["maxAttenuation"],
      })
    }
  })

const cableProfileFormValidationSchema = z.object({
  cable_profile_name: z.string().trim().min(1, "Profile name is required."),
  profile_key_value: z.string().trim().min(1, "Profile key is required."),
  cable_type_id: z.string().trim().min(1, "Cable type is required."),
  wavelength_configs: z
    .array(wavelengthConfigInputValidationSchema)
    .min(1, "Add at least one wavelength.")
    .superRefine((configs, ctx) => {
      const seen = new Set<string>()
      configs.forEach((config, index) => {
        const nm = config.wavelength.trim()
        if (!nm) return
        if (seen.has(nm)) {
          ctx.addIssue({
            code: "custom",
            message: `${nm} nm is already listed.`,
            path: [index, "wavelength"],
          })
        }
        seen.add(nm)
      })
    }),
  status: z.boolean(),
})

export function CableProfileFormPage({ profileId }: { profileId?: string }) {
  const router = useRouter()
  const isEditing = !!profileId

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
    error: profileError,
  } = useCableProfile(isEditing ? profileId : undefined)
  const { data: profileColorsResponse } = useCableProfileColors()
  const { data: cableTypes = [] } = useCableTypes()

  const createMutation = useCreateCableProfile({
    onSuccess: () => router.push("/cable-profile-management"),
  })
  const updateMutation = useUpdateCableProfile({
    onSuccess: (_updated, variables) => router.push(`/cable-profile-management/${variables.id}`),
  })

  const [formData, setFormData] = useState<CableProfileFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [prefilledProfileId, setPrefilledProfileId] = useState<string | undefined>(undefined)
  const [syncedTemplateAutoSelectKey, setSyncedTemplateAutoSelectKey] = useState<string>("")
  const [structureErrors, setStructureErrors] = useState<StructureErrors>({})
  /** Create mode: the built-in template the structure was prefilled from, or CUSTOM_START. */
  const [startFrom, setStartFrom] = useState<string>("")

  if (isEditing && profile && prefilledProfileId !== profileId) {
    setPrefilledProfileId(profileId)
    setFormData(toFormState(profile))
  }

  const profileColorTemplates = useMemo(
    () => profileColorsResponse?.profiles ?? [],
    [profileColorsResponse]
  )
  const cableTypeOptions = useMemo(
    () =>
      cableTypes
        .map((cableType) => ({
          id: String(cableType.id),
          name: cableType.name,
        }))
        .filter((cableType) => cableType.id.length > 0),
    [cableTypes]
  )

  function getFieldError(path: string): string | undefined {
    return fieldErrors[path]
  }

  if (cableTypeOptions.length > 0) {
    const hasValidCableType = cableTypeOptions.some((cableType) => cableType.id === formData.cable_type_id)

    if (!hasValidCableType) {
      const resolvedCableTypeId =
        (isEditing && profile && resolveProfileCableTypeId(profile, cableTypeOptions)) || cableTypeOptions[0].id

      if (resolvedCableTypeId !== formData.cable_type_id) {
        setFormData((prev) => ({ ...prev, cable_type_id: resolvedCableTypeId }))
      }
    }
  }

  const availableProfileTemplates = useMemo(() => {
    if (!formData.cable_type_id) return [] as CableProfileColor[]

    const selectedCableType = cableTypeOptions.find((cableType) => cableType.id === formData.cable_type_id)
    if (!selectedCableType) return [] as CableProfileColor[]

    const selectedTypeKey = normalizeTypeName(selectedCableType.name)
    return profileColorTemplates.filter((template) => normalizeTypeName(template.cable_type) === selectedTypeKey)
  }, [formData.cable_type_id, cableTypeOptions, profileColorTemplates])

  const selectedCableTypeName = cableTypeOptions.find((cableType) => cableType.id === formData.cable_type_id)?.name ?? ""
  const templateAutoSelectKey = `${formData.cable_type_id}::${profileColorsResponse ? "loaded" : "loading"}`

  if (!isEditing && formData.cable_type_id && syncedTemplateAutoSelectKey !== templateAutoSelectKey) {
    setSyncedTemplateAutoSelectKey(templateAutoSelectKey)

    const hasValidSelectedTemplate = availableProfileTemplates.some((template) => template.profile_key_value === startFrom)
    if (startFrom === CUSTOM_START) {
      const layout = layoutForCableTypeName(selectedCableTypeName)
      if (layout && layout !== formData.structure.cable_type) {
        setFormData((prev) => ({ ...prev, structure: { ...prev.structure, cable_type: layout } }))
      }
    } else if (!hasValidSelectedTemplate) {
      handleStartFromSelect(availableProfileTemplates[0]?.profile_key_value ?? CUSTOM_START)
    }
  }

  function handleStartFromSelect(value: string) {
    setStartFrom(value)
    setStructureErrors({})
    const template = availableProfileTemplates.find((t) => t.profile_key_value === value)

    if (!template) {
      setFormData((prev) => ({
        ...prev,
        cable_profile_name: "",
        profile_key_value: "",
        structure: emptyStructure(layoutForCableTypeName(selectedCableTypeName)),
      }))
      return
    }

    // Templates only define the structure; wavelengths typed so far are kept.
    setFormData((prev) => ({
      ...prev,
      cable_profile_name: template.profile_display_name,
      profile_key_value: template.profile_key_value,
      structure: structureFromColorProfile(template),
    }))
  }

  function updateWavelengthConfig(key: string, next: Partial<Omit<WavelengthConfigInput, "key">>) {
    setFormData((prev) => ({
      ...prev,
      wavelength_configs: prev.wavelength_configs.map((config) =>
        config.key === key ? { ...config, ...next } : config
      ),
    }))
  }

  function addWavelengthConfig() {
    setFormData((prev) => ({
      ...prev,
      wavelength_configs: [...prev.wavelength_configs, emptyWavelengthConfig()],
    }))
  }

  function removeWavelengthConfig(key: string) {
    // Row-indexed errors would point at the wrong rows once one is removed.
    setFieldErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([path]) => !path.startsWith("wavelength_configs")))
    )
    setFormData((prev) =>
      prev.wavelength_configs.length <= 1
        ? prev
        : { ...prev, wavelength_configs: prev.wavelength_configs.filter((config) => config.key !== key) }
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)

    const normalizedFormData: CableProfileFormState = {
      ...formData,
      profile_key_value: formData.profile_key_value.trim() || suggestProfileKey(formData.structure),
    }

    const validationResult = cableProfileFormValidationSchema.safeParse(normalizedFormData)
    const nextStructureErrors = validateStructureInput(normalizedFormData.structure)
    setStructureErrors(nextStructureErrors)
    if (!validationResult.success) {
      const nextFieldErrors: Record<string, string> = {}

      for (const issue of validationResult.error.issues) {
        const path = issue.path.join(".")
        if (path && !nextFieldErrors[path]) {
          nextFieldErrors[path] = issue.message
        }
      }

      setFieldErrors(nextFieldErrors)
      setFormError(validationResult.error.issues[0]?.message ?? "Please check form inputs.")
      return
    }

    setFieldErrors({})

    const structureMessage = Object.values(nextStructureErrors)[0]
    if (structureMessage) {
      setFormError(`Fiber structure: ${structureMessage}`)
      return
    }
    const structure = toStructurePayload(normalizedFormData.structure)

    const payloadBase = {
      cable_profile_name: normalizedFormData.cable_profile_name.trim(),
      cable_type_id: parseNumber(normalizedFormData.cable_type_id),
      profile_key_value: normalizedFormData.profile_key_value.trim(),
      structure,
      wavelength_configs: mapWavelengthConfigs(normalizedFormData.wavelength_configs),
      status: normalizedFormData.status,
    }

    const createPayloadBase = {
      cable_profile_name: normalizedFormData.cable_profile_name.trim(),
      cable_type_id: parseNumber(normalizedFormData.cable_type_id),
      profile_key_value: normalizedFormData.profile_key_value.trim(),
      structure,
      wavelength_configs: mapWavelengthConfigs(normalizedFormData.wavelength_configs),
      status: normalizedFormData.status,
    }

    console.log("Cable profile payload:", isEditing ? payloadBase : createPayloadBase)

    if (isEditing && profileId) {
      const parsed = cableProfileUpdateSchema.safeParse(payloadBase)
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? "Please check form inputs.")
        return
      }
      updateMutation.mutate({ id: profileId, data: parsed.data as CableProfileUpdatePayload })
      return
    }

    const parsed = cableProfileCreateSchema.safeParse(createPayloadBase)
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check form inputs.")
      return
    }
    createMutation.mutate(parsed.data as CableProfileCreatePayload)
  }

  if (isEditing && isProfileLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading cable profile...</p>
      </div>
    )
  }

  if (isEditing && (isProfileError || !profile)) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isProfileError ? getErrorMessage(profileError, "Cable profile not found.") : "Cable profile not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/cable-profile-management">Back to Registry</Link>
        </Button>
      </div>
    )
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/cable-profile-management" className="hover:text-foreground transition-colors">
          Cable Profile Registry
        </Link>
        {isEditing && profile && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <Link href={`/cable-profile-management/${profile.id}`} className="hover:text-foreground transition-colors truncate max-w-xs">
              {profile.cable_profile_name}
            </Link>
          </>
        )}
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium">{isEditing ? "Edit" : "Add Profile"}</span>
      </nav>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeftIcon />
        </Button>
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">{isEditing ? "Edit Cable Profile" : "Add New Cable Profile"}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditing ? `Update details for ${profile?.cable_profile_name}` : "Fill in details to create a cable profile."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="rounded-xl bg-card shadow-card ring-1 ring-border p-6 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="cable-type-id">
              Cable Type <span className="text-destructive">*</span>
            </Label>
            <Select
              key={`cable-type-${formData.cable_type_id}-${cableTypeOptions.length}`}
              value={formData.cable_type_id}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, cable_type_id: value }))}
              disabled={isEditing}
            >
              <SelectTrigger id="cable-type-id" className="w-full">
                <SelectValue placeholder="Select cable type" />
              </SelectTrigger>
              <SelectContent>
                {cableTypeOptions.map((cableType) => (
                  <SelectItem key={cableType.id} value={cableType.id}>
                    {cableType.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {getFieldError("cable_type_id") && (
              <p className="text-xs text-destructive">{getFieldError("cable_type_id")}</p>
            )}
          </div>
          {!isEditing && (
            <div className="space-y-1.5">
              <Label htmlFor="start-from">Start From</Label>
              <Select value={startFrom} onValueChange={handleStartFromSelect} disabled={!formData.cable_type_id}>
                <SelectTrigger id="start-from" className="w-full">
                  <SelectValue placeholder={formData.cable_type_id ? "Select a template" : "Select cable type first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CUSTOM_START}>Custom profile (blank)</SelectItem>
                  {availableProfileTemplates.map((template) => (
                    <SelectItem key={template.profile_key_value} value={template.profile_key_value}>
                      Template: {template.profile_display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">A template only prefills the structure below; everything stays editable.</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">
              Profile Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="profile-name"
              placeholder="e.g. 6*24*12 IBR"
              value={formData.cable_profile_name}
              onChange={(e) => setFormData((prev) => ({ ...prev, cable_profile_name: e.target.value }))}
            />
            {getFieldError("cable_profile_name") && (
              <p className="text-xs text-destructive">{getFieldError("cable_profile_name")}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-key">
              Profile Key <span className="text-destructive">*</span>
            </Label>
            <Input
              id="profile-key"
              placeholder={suggestProfileKey(formData.structure) || "e.g. 6S_24R_12F_CUSTOM"}
              value={formData.profile_key_value}
              onChange={(e) => setFormData((prev) => ({ ...prev, profile_key_value: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">Unique ID for this profile. Left empty, the suggestion shown is used.</p>
            {getFieldError("profile_key_value") && (
              <p className="text-xs text-destructive">{getFieldError("profile_key_value")}</p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fiber Structure</h2>
          <Separator />
          {isEditing && (
            <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Changes apply to testing sessions started after saving; existing sessions keep their fiber grid.
            </p>
          )}
          {isEditing && profile && !(profile as CableProfile & { colorProfile?: unknown }).colorProfile && (
            <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              This profile has no fiber structure yet, so testing sessions can&apos;t be started for it. Define one below.
            </p>
          )}
          <StructureEditor
            value={formData.structure}
            onChange={(structure) => setFormData((prev) => ({ ...prev, structure }))}
            templates={profileColorTemplates}
            errors={structureErrors}
            disabled={isSaving}
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Wavelengths</h2>
            <Button type="button" size="sm" variant="outline" onClick={addWavelengthConfig} disabled={isSaving}>
              <PlusIcon data-icon="inline-start" />
              Add Wavelength
            </Button>
          </div>
          <Separator />
          <FieldDescription>
            Wavelengths tested for this profile and their limits. Leave min or max attenuation empty for no limit.
          </FieldDescription>
          {getFieldError("wavelength_configs") && <FieldError>{getFieldError("wavelength_configs")}</FieldError>}
          <div className="flex flex-col gap-4">
            {formData.wavelength_configs.map((config, index) => (
              <div key={config.key} className="flex flex-col gap-3">
                {index > 0 && <Separator />}
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium">Wavelength {index + 1}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => removeWavelengthConfig(config.key)}
                    disabled={isSaving || formData.wavelength_configs.length <= 1}
                    aria-label={`Remove wavelength ${index + 1}`}
                  >
                    <Trash2Icon data-icon="inline-start" />
                    Remove
                  </Button>
                </div>
                <FieldGroup className="grid grid-cols-2 gap-4 md:grid-cols-5">
                  {WAVELENGTH_FIELDS.map((field) => {
                    const error = getFieldError(`wavelength_configs.${index}.${field.name}`)
                    const inputId = `${config.key}-${field.name}`
                    return (
                      <Field key={field.name} data-invalid={error ? true : undefined}>
                        <FieldLabel htmlFor={inputId}>
                          {field.label}
                          {field.required && <span className="text-destructive">*</span>}
                        </FieldLabel>
                        <Input
                          id={inputId}
                          type={field.type}
                          step={field.step}
                          min={field.type === "number" ? 0 : undefined}
                          inputMode={field.inputMode}
                          placeholder={field.placeholder}
                          value={config[field.name]}
                          onChange={(e) => updateWavelengthConfig(config.key, { [field.name]: e.target.value })}
                          aria-invalid={error ? true : undefined}
                          disabled={isSaving}
                        />
                        {error && <FieldError>{error}</FieldError>}
                      </Field>
                    )
                  })}
                </FieldGroup>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="status"
              checked={formData.status}
              disabled={!isEditing}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, status: checked === true }))}
            />
            <span className="text-sm">{formData.status ? "Active" : "Inactive"}</span>
          </div>
        </div>

        {formError && <p className="text-sm text-destructive">{formError}</p>}

        <Separator />

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Profile"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSaving}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
