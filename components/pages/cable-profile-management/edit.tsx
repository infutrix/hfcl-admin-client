"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon, MinusIcon, PlusIcon } from "lucide-react"
import { z } from "zod"

import {
  cableProfileCreateSchema,
  cableProfileUpdateSchema,
  type CableProfileColor,
  type CableProfile,
  type CableProfileCreatePayload,
  type CableProfileUpdatePayload,
  type CableProfileWavelengthConfig,
} from "@/lib/schema/cable-profile.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCableProfile,
  useCableProfileColors,
  useCreateCableProfile,
  useUpdateCableProfile,
} from "@/lib/hooks/use-cable-profiles"
import { useCableTypes } from "@/lib/hooks/use-cable-types"
import { useWavelengthConfigs } from "@/lib/hooks/use-wavelengths"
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

type WavelengthConfigInput = {
  wavelength_id: string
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

const EMPTY_WAVELENGTH_CONFIG: WavelengthConfigInput = {
  wavelength_id: "",
  wavelength: "",
  gri: "",
  minAttenuation: "",
  maxAttenuation: "",
  unit: "dB/km",
}

const EMPTY_FORM: CableProfileFormState = {
  cable_profile_name: "",
  profile_key_value: "",
  cable_type_id: "",
  structure: emptyStructure(),
  wavelength_configs: [{ ...EMPTY_WAVELENGTH_CONFIG }],
  status: true,
}

function toWavelengthConfigInput(config: CableProfileWavelengthConfig): WavelengthConfigInput {
  const rawConfig = config as CableProfileWavelengthConfig & {
    cable_wavelength_id?: number | string
    cableWavelengthId?: number | string
    wavelengthId?: number | string
    minAttn?: number | string
    maxAttn?: number | string
    min_attenuation?: number | string
    max_attenuation?: number | string
    cable_wavelength?: {
      id?: number | string
      value?: number | string
      unit?: string
    } | null
    cableWavelength?: {
      id?: number | string
      value?: number | string
      unit?: string
    } | null
  }

  const wavelengthId =
    rawConfig.cable_wavelength_id ??
    rawConfig.cableWavelengthId ??
    rawConfig.wavelength_id ??
    rawConfig.wavelengthId ??
    rawConfig.cable_wavelength?.id ??
    rawConfig.cableWavelength?.id ??
    ""
  const wavelengthValue =
    rawConfig.wavelength ?? rawConfig.cable_wavelength?.value ?? rawConfig.cableWavelength?.value ?? ""
  const minAttenuationValue =
    rawConfig.minAttenuation ?? rawConfig.min_attenuation ?? rawConfig.minAttn ?? ""
  const maxAttenuationValue =
    rawConfig.maxAttenuation ?? rawConfig.max_attenuation ?? rawConfig.maxAttn ?? ""
  const unitValue = rawConfig.unit || rawConfig.cable_wavelength?.unit || rawConfig.cableWavelength?.unit || "dB/km"

  return {
    wavelength_id: String(wavelengthId),
    wavelength: String(wavelengthValue),
    gri: String(rawConfig.gri ?? ""),
    minAttenuation: String(minAttenuationValue),
    maxAttenuation: String(maxAttenuationValue),
    unit: unitValue,
  }
}

function extractWavelengthConfigs(profile: CableProfile): CableProfileWavelengthConfig[] {
  const rawProfile = profile as CableProfile & {
    data?: Record<string, unknown>
    wavelength_configs?: unknown
    wavelengthConfigs?: unknown
    configs?: unknown
    wavelengthConfig?: unknown
    wavelength_config?: unknown
    cable_profile_wavelength_configs?: unknown
  }

  const candidates: unknown[] = [
    rawProfile.wavelength_configs,
    rawProfile.wavelengthConfigs,
    rawProfile.configs,
    rawProfile.wavelengthConfig,
    rawProfile.wavelength_config,
    rawProfile.cable_profile_wavelength_configs,
    rawProfile.data?.wavelength_configs,
    rawProfile.data?.wavelengthConfigs,
    rawProfile.data?.configs,
    rawProfile.data?.wavelengthConfig,
    rawProfile.data?.wavelength_config,
    rawProfile.data?.cable_profile_wavelength_configs,
  ]

  function looksLikeWavelengthConfig(value: unknown): boolean {
    if (!value || typeof value !== "object") return false
    const row = value as Record<string, unknown>

    return (
      "cable_wavelength_id" in row ||
      "cableWavelengthId" in row ||
      "wavelength_id" in row ||
      "wavelengthId" in row ||
      "min_attenuation" in row ||
      "max_attenuation" in row ||
      "minAttenuation" in row ||
      "maxAttenuation" in row
    )
  }

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      if (candidate.length === 0 || looksLikeWavelengthConfig(candidate[0])) {
        return candidate as CableProfileWavelengthConfig[]
      }
    }

    if (candidate && typeof candidate === "object") {
      const values = Object.values(candidate)
      if (values.length > 0 && values.every((value) => value && typeof value === "object")) {
        return values as CableProfileWavelengthConfig[]
      }
    }
  }

  // Final fallback: discover first array-shaped relation that matches wavelength-config fields.
  const containers: Array<Record<string, unknown>> = []
  if (rawProfile && typeof rawProfile === "object") {
    containers.push(rawProfile as unknown as Record<string, unknown>)
  }
  if (rawProfile.data && typeof rawProfile.data === "object") {
    containers.push(rawProfile.data)
  }

  for (const container of containers) {
    for (const value of Object.values(container)) {
      if (!Array.isArray(value) || value.length === 0) continue
      if (looksLikeWavelengthConfig(value[0])) {
        return value as CableProfileWavelengthConfig[]
      }
    }
  }

  const visited = new Set<unknown>()

  function findConfigsDeep(node: unknown): CableProfileWavelengthConfig[] | null {
    if (!node || typeof node !== "object") return null
    if (visited.has(node)) return null
    visited.add(node)

    if (Array.isArray(node)) {
      if (node.length > 0 && looksLikeWavelengthConfig(node[0])) {
        return node as CableProfileWavelengthConfig[]
      }

      for (const item of node) {
        const nested = findConfigsDeep(item)
        if (nested) return nested
      }

      return null
    }

    for (const value of Object.values(node as Record<string, unknown>)) {
      const nested = findConfigsDeep(value)
      if (nested) return nested
    }

    return null
  }

  const deepMatch = findConfigsDeep(rawProfile)
  if (deepMatch) {
    return deepMatch
  }

  return []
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
      wavelength_configs?: CableProfileWavelengthConfig[]
      wavelengthConfigs?: CableProfileWavelengthConfig[]
      configs?: CableProfileWavelengthConfig[]
      colorProfile?: CableProfileColor
    }
    cable_type_id?: number | string
    cableTypeId?: number | string
    cable_type?: { id?: number | string; name?: string } | string
    cableType?: { id?: number | string; name?: string } | string
    cable_type_name?: string
    cableTypeName?: string
    wavelengthConfigs?: CableProfileWavelengthConfig[]
    wavelength_configs?: CableProfileWavelengthConfig[]
    configs?: CableProfileWavelengthConfig[]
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

  const profileWavelengthConfigs = extractWavelengthConfigs(profile)
  const profileColorProfile = rawProfile.colorProfile ?? rawProfile.data?.colorProfile

  return {
    cable_profile_name: profile.cable_profile_name,
    profile_key_value: rawProfile.profile_key_value ?? rawProfile.data?.profile_key_value ?? profile.cable_profile_name,
    cable_type_id: String(profileCableTypeId),
    structure: profileColorProfile ? structureFromColorProfile(profileColorProfile) : emptyStructure(),
    wavelength_configs: profileWavelengthConfigs.length
      ? profileWavelengthConfigs.map(toWavelengthConfigInput)
      : [{ ...EMPTY_WAVELENGTH_CONFIG }],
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

function toStringValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ""
  return typeof value === "number" ? String(value) : value
}

function mapWavelengthConfigs(wavelengthConfigs: WavelengthConfigInput[]): CableProfileWavelengthConfig[] {
  return wavelengthConfigs.map((config) => ({
    wavelength_id: parseNumber(config.wavelength_id),
    wavelength: parseNumber(config.wavelength),
    gri: parseNumber(config.gri),
    minAttenuation: parseNumber(config.minAttenuation),
    maxAttenuation: parseNumber(config.maxAttenuation),
    unit: config.unit.trim(),
  }))
}

/** "Start from" value for a profile not based on a built-in template. */
const CUSTOM_START = "__custom__"

const wavelengthConfigInputValidationSchema = z
  .object({
    wavelength_id: z.string().trim().min(1, "Wavelength selection is required."),
    wavelength: z.string().trim(),
    gri: z.string().trim(),
    minAttenuation: z.string().trim(),
    maxAttenuation: z.string().trim(),
    unit: z.string().trim(),
  })
  .superRefine((config, ctx) => {
    if (!config.wavelength || !config.gri || !config.minAttenuation || !config.maxAttenuation || !config.unit) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Selected wavelength details are incomplete.",
        path: ["wavelength_id"],
      })
    }
  })

const cableProfileFormValidationSchema = z.object({
  cable_profile_name: z.string().trim().min(1, "Profile name is required."),
  profile_key_value: z.string().trim().min(1, "Profile key is required."),
  cable_type_id: z.string().trim().min(1, "Cable type is required."),
  wavelength_configs: z.array(wavelengthConfigInputValidationSchema).min(1, "At least one wavelength config is required."),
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
  const { data: wavelengthConfigs = [] } = useWavelengthConfigs()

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

    const initialFormState = toFormState(profile)
    const hasBlankWavelengthId = initialFormState.wavelength_configs.some((config) => !config.wavelength_id)
    const fallbackRows = hasBlankWavelengthId
      ? extractWavelengthConfigs(profile).map(toWavelengthConfigInput)
      : []

    setFormData(
      fallbackRows.length ? { ...initialFormState, wavelength_configs: fallbackRows } : initialFormState
    )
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

  const wavelengthOptions = useMemo(
    () => {
      const byWavelengthId = new Map<
        string,
        {
          id: string
          value: number
          wavelengthUnit: string
          gri: string
          minAttenuation: string
          maxAttenuation: string
          attenuationUnit: string
        }
      >()

      for (const config of wavelengthConfigs) {
        const id = String(config.id)
        if (byWavelengthId.has(id)) continue

        byWavelengthId.set(id, {
          id,
          value: config.value,
          wavelengthUnit: config.wavelength_unit,
          gri: toStringValue(config.gri),
          minAttenuation: toStringValue(config.min_attenuation),
          maxAttenuation: toStringValue(config.max_attenuation),
          attenuationUnit: config.unit,
        })
      }

      if (isEditing && profile) {
        const profileConfigs = extractWavelengthConfigs(profile)

        for (const config of profileConfigs) {
          const rawConfig = config as CableProfileWavelengthConfig & {
            cable_wavelength_id?: number | string
            cableWavelengthId?: number | string
            wavelength_id?: number | string
            wavelengthId?: number | string
            wavelength?: number | string
            cable_wavelength?: {
              id?: number | string
              value?: number | string
              unit?: string
            } | null
            cableWavelength?: {
              id?: number | string
              value?: number | string
              unit?: string
            } | null
            minAttenuation?: number | string
            min_attenuation?: number | string
            maxAttenuation?: number | string
            max_attenuation?: number | string
            unit?: string
            gri?: number | string
          }

          const id = String(
            rawConfig.cable_wavelength_id ??
              rawConfig.cableWavelengthId ??
              rawConfig.wavelength_id ??
              rawConfig.wavelengthId ??
              rawConfig.cable_wavelength?.id ??
              rawConfig.cableWavelength?.id ??
              ""
          )

          if (!id || byWavelengthId.has(id)) continue

          const value = Number(
            rawConfig.wavelength ?? rawConfig.cable_wavelength?.value ?? rawConfig.cableWavelength?.value ?? 0
          )

          byWavelengthId.set(id, {
            id,
            value: Number.isFinite(value) ? value : 0,
            wavelengthUnit:
              rawConfig.cable_wavelength?.unit ?? rawConfig.cableWavelength?.unit ?? "nm",
            gri: toStringValue(rawConfig.gri ?? ""),
            minAttenuation: toStringValue(rawConfig.minAttenuation ?? rawConfig.min_attenuation ?? ""),
            maxAttenuation: toStringValue(rawConfig.maxAttenuation ?? rawConfig.max_attenuation ?? ""),
            attenuationUnit: rawConfig.unit ?? "dB/km",
          })
        }
      }

      return Array.from(byWavelengthId.values())
    },
    [wavelengthConfigs, isEditing, profile]
  )

  const availableProfileTemplates = useMemo(() => {
    if (!formData.cable_type_id) return [] as CableProfileColor[]

    const selectedCableType = cableTypeOptions.find((cableType) => cableType.id === formData.cable_type_id)
    if (!selectedCableType) return [] as CableProfileColor[]

    const selectedTypeKey = normalizeTypeName(selectedCableType.name)
    return profileColorTemplates.filter((template) => normalizeTypeName(template.cable_type) === selectedTypeKey)
  }, [formData.cable_type_id, cableTypeOptions, profileColorTemplates])

  const defaultCreateWavelengthConfig = useMemo(() => {
    const firstOption = wavelengthOptions[0]
    if (!firstOption) {
      return { ...EMPTY_WAVELENGTH_CONFIG }
    }

    return {
      wavelength_id: firstOption.id,
      wavelength: String(firstOption.value),
      gri: firstOption.gri,
      minAttenuation: firstOption.minAttenuation,
      maxAttenuation: firstOption.maxAttenuation,
      unit: firstOption.attenuationUnit,
    }
  }, [wavelengthOptions])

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
        wavelength_configs: [{ ...defaultCreateWavelengthConfig }],
      }))
      return
    }

    setFormData((prev) => ({
      ...prev,
      cable_profile_name: template.profile_display_name,
      profile_key_value: template.profile_key_value,
      structure: structureFromColorProfile(template),
      wavelength_configs: [{ ...defaultCreateWavelengthConfig }],
    }))
  }

  const profileFallbackWavelengthConfigs = useMemo(() => {
    if (!isEditing || !profile) return [] as WavelengthConfigInput[]
    return extractWavelengthConfigs(profile).map(toWavelengthConfigInput)
  }, [isEditing, profile])

  const effectiveWavelengthConfigs = useMemo(
    () =>
      formData.wavelength_configs.map((config, index) => {
        if (config.wavelength_id) return config
        const fallback = profileFallbackWavelengthConfigs[index]
        return fallback ?? config
      }),
    [formData.wavelength_configs, profileFallbackWavelengthConfigs]
  )

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return
    if (!isEditing || !profile) return

    // Debug helper for runtime payload/prefill mismatches.
    console.log("[CableProfile/Edit] Prefill debug", {
      profile,
      extractedWavelengthConfigs: extractWavelengthConfigs(profile),
      formWavelengthConfigs: formData.wavelength_configs,
      wavelengthOptions,
    })
  }, [isEditing, profile, formData.wavelength_configs, wavelengthOptions])

  function updateWavelengthConfig(index: number, next: Partial<WavelengthConfigInput>) {
    setFormData((prev) => ({
      ...prev,
      wavelength_configs: prev.wavelength_configs.map((config, i) => (i === index ? { ...config, ...next } : config)),
    }))
  }

  function handleWavelengthSelect(index: number, wavelengthId: string) {
    const selected = wavelengthOptions.find((wavelength) => wavelength.id === wavelengthId)
    updateWavelengthConfig(index, {
      wavelength_id: wavelengthId,
      wavelength: selected ? String(selected.value) : "",
      gri: selected?.gri ?? "",
      minAttenuation: selected?.minAttenuation ?? "",
      maxAttenuation: selected?.maxAttenuation ?? "",
      unit: selected?.attenuationUnit ?? "dB/km",
    })
  }

  function addWavelengthConfig() {
    setFormData((prev) => ({
      ...prev,
      wavelength_configs: [...prev.wavelength_configs, { ...EMPTY_WAVELENGTH_CONFIG }],
    }))
  }

  function removeWavelengthConfig(index: number) {
    if (formData.wavelength_configs.length <= 1) return
    setFormData((prev) => ({
      ...prev,
      wavelength_configs: prev.wavelength_configs.filter((_, i) => i !== index),
    }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)

    const normalizedFormData: CableProfileFormState = {
      ...formData,
      profile_key_value: formData.profile_key_value.trim() || suggestProfileKey(formData.structure),
      wavelength_configs: effectiveWavelengthConfigs,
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
          <h1 className="text-xl font-semibold">{isEditing ? "Edit Cable Profile" : "Add New Cable Profile"}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditing ? `Update details for ${profile?.cable_profile_name}` : "Fill in details to create a cable profile."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-border/60 bg-card p-6 space-y-6">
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

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Wavelength Configs</h2>
            <Button type="button" size="sm" variant="outline" onClick={addWavelengthConfig}>
              <PlusIcon />
              Add Config
            </Button>
          </div>
          <Separator />
          {formData.wavelength_configs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No wavelength config added yet.</p>
          ) : (
            <div className="space-y-4">
              {effectiveWavelengthConfigs.map((config, index) => (
                <div key={`wavelength-config-${index}`} className="rounded-xl border border-border/60 p-4 space-y-3">
                  {getFieldError(`wavelength_configs.${index}.wavelength_id`) && (
                    <p className="text-xs text-destructive">{getFieldError(`wavelength_configs.${index}.wavelength_id`)}</p>
                  )}
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-1.5">
                      <Label>
                        Wavelength <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={config.wavelength_id}
                        onValueChange={(value) => handleWavelengthSelect(index, value)}
                        disabled={wavelengthOptions.length === 0 || isSaving}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select wavelength" />
                        </SelectTrigger>
                        <SelectContent>
                          {wavelengthOptions.map((wavelength) => (
                            <SelectItem key={wavelength.id} value={wavelength.id}>
                              {wavelength.value} {wavelength.wavelengthUnit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label>IOR</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={config.gri}
                        readOnly
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Min Attn</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={config.minAttenuation}
                        readOnly
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Max Attn</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={config.maxAttenuation}
                        readOnly
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => removeWavelengthConfig(index)}
                      disabled={!isEditing || formData.wavelength_configs.length <= 1}
                    >
                      <MinusIcon />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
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
