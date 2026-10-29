"use client"

import { useMemo, useState } from "react"
import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { CableLayout, CableProfileColor, CableProfileStructurePayload } from "@/lib/schema/cable-profile.schema"
import { cn } from "@/lib/utils"

export const CABLE_LAYOUTS: { value: CableLayout; label: string }[] = [
  { value: "IBR", label: "IBR (strand › ribbon › fiber)" },
  { value: "FLAT_RIBBON", label: "Flat ribbon (ribbon › fiber)" },
  { value: "MULTI_TUBE", label: "Multi tube (tube › fiber)" },
]

/** Row keys of `physical_dimensions`; labels match the testing app. */
const DIMENSION_FIELDS = [
  { key: "ID", label: "Tube ID" },
  { key: "OD", label: "Tube OD" },
  { key: "FRP", label: "FRP" },
  { key: "Inner", label: "Inner" },
  { key: "Outer", label: "Outer" },
  { key: "Cable dia", label: "Cable dia" },
] as const
type DimensionKey = (typeof DIMENSION_FIELDS)[number]["key"]

const MAX_COUNT = 144
const MAX_TOTAL_FIBERS = 20_000

/** Form-side structure: counts and dimensions stay strings while being typed. */
export type StructureInput = {
  cable_type: CableLayout | ""
  strandCount: string
  ribbonCount: string
  tubeCount: string
  fiberCount: string
  strandColors: string[]
  fiberColors: string[]
  innerTubeColors: string[]
  outerTubeColors: string[]
  dimensions: Record<DimensionKey, { min: string; max: string }>
}

export type StructureErrors = Partial<
  Record<"cable_type" | "strandCount" | "ribbonCount" | "tubeCount" | "fiberCount" | "strandColors" | "fiberColors" | "tubeColors" | "dimensions" | "total", string>
>

function emptyDimensions(): StructureInput["dimensions"] {
  return Object.fromEntries(DIMENSION_FIELDS.map((f) => [f.key, { min: "", max: "" }])) as StructureInput["dimensions"]
}

export function emptyStructure(cable_type: CableLayout | "" = ""): StructureInput {
  return {
    cable_type,
    strandCount: "",
    ribbonCount: "",
    tubeCount: "",
    fiberCount: "",
    strandColors: [],
    fiberColors: [],
    innerTubeColors: [],
    outerTubeColors: [],
    dimensions: emptyDimensions(),
  }
}

const str = (value: number | undefined) => (value === undefined || value === null ? "" : String(value))

/** Prefill from a built-in template or a saved profile's resolved `colorProfile`. */
export function structureFromColorProfile(cp: CableProfileColor): StructureInput {
  const dimensions = emptyDimensions()
  const [minRow = [], maxRow = []] = cp.physical_dimensions ?? []
  for (const f of DIMENSION_FIELDS) {
    dimensions[f.key] = {
      min: str(minRow.find((d) => d.key === f.key)?.value),
      max: str(maxRow.find((d) => d.key === f.key)?.value),
    }
  }
  return {
    cable_type: layoutFromValue(cp.cable_type),
    strandCount: str(cp.strandCount),
    ribbonCount: str(cp.ribbonCount),
    tubeCount: str(cp.tubeCount),
    fiberCount: str(cp.fiberCount),
    strandColors: cp.strandColors ?? [],
    fiberColors: cp.fiberColors ?? [],
    innerTubeColors: cp.tubeColors?.innerLayer ?? [],
    outerTubeColors: cp.tubeColors?.outerLayer ?? [],
    dimensions,
  }
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
}

function layoutFromValue(value: string): CableLayout | "" {
  return CABLE_LAYOUTS.find((l) => normalizeName(l.value) === normalizeName(value))?.value ?? ""
}

/** Best guess from a cable type name such as "IBR", "Flat Ribbon" or "Multi Tube". */
export function layoutForCableTypeName(name: string): CableLayout | "" {
  const n = normalizeName(name)
  if (n.includes("ibr")) return "IBR"
  if (n.includes("flat") || n.includes("ribbon")) return "FLAT_RIBBON"
  if (n.includes("tube")) return "MULTI_TUBE"
  return ""
}

function toCount(value: string): number | null {
  const n = Number(value)
  return value.trim() && Number.isInteger(n) && n >= 1 && n <= MAX_COUNT ? n : null
}

export function totalFibersOf(s: StructureInput): number | null {
  const fiber = toCount(s.fiberCount)
  if (fiber === null) return null
  if (s.cable_type === "IBR") {
    const strand = toCount(s.strandCount)
    const ribbon = toCount(s.ribbonCount)
    return strand && ribbon ? strand * ribbon * fiber : null
  }
  if (s.cable_type === "FLAT_RIBBON") {
    const ribbon = toCount(s.ribbonCount)
    return ribbon ? ribbon * fiber : null
  }
  if (s.cable_type === "MULTI_TUBE") {
    const tube = toCount(s.tubeCount)
    return tube ? tube * fiber : null
  }
  return null
}

/** Same naming as the built-in templates (e.g. 6S_24R_12F), marked custom so it can't clash with one. */
export function suggestProfileKey(s: StructureInput): string {
  const parts =
    s.cable_type === "IBR"
      ? [`${s.strandCount}S`, `${s.ribbonCount}R`, `${s.fiberCount}F`]
      : s.cable_type === "FLAT_RIBBON"
        ? [`${s.ribbonCount}R`, `${s.fiberCount}F`, "FLAT_RIBBON"]
        : s.cable_type === "MULTI_TUBE"
          ? [`${s.tubeCount}T`, `${s.fiberCount}F`, "MULTI_TUBE"]
          : []
  return totalFibersOf(s) === null ? "" : [...parts, "CUSTOM"].join("_")
}

function duplicates(colors: string[]): string[] {
  const seen = new Set<string>()
  const dupes = new Set<string>()
  for (const c of colors) {
    const k = c.trim().toLowerCase()
    if (seen.has(k)) dupes.add(c.trim())
    seen.add(k)
  }
  return [...dupes]
}

/** Mirrors the API's validateStructure so problems show next to the field instead of after saving. */
export function validateStructureInput(s: StructureInput): StructureErrors {
  const errors: StructureErrors = {}
  if (!s.cable_type) {
    errors.cable_type = "Choose a fiber layout."
    return errors
  }

  const count = (key: "strandCount" | "ribbonCount" | "tubeCount" | "fiberCount") => {
    const n = toCount(s[key])
    if (n === null) errors[key] = `Enter a whole number from 1 to ${MAX_COUNT}.`
    return n
  }
  const colors = (key: "strandColors" | "fiberColors", list: string[], expected: number | null, noun: string) => {
    const dupes = duplicates(list)
    if (dupes.length) errors[key] = `Each ${noun} needs its own color (repeated: ${dupes.join(", ")}).`
    else if (expected !== null && list.length !== expected) errors[key] = `Add exactly ${expected} colors, one per ${noun} (now ${list.length}).`
  }

  colors("fiberColors", s.fiberColors, count("fiberCount"), "fiber")
  if (s.cable_type === "IBR") {
    const strand = count("strandCount")
    count("ribbonCount")
    colors("strandColors", s.strandColors, strand, "strand")
  } else if (s.cable_type === "FLAT_RIBBON") {
    count("ribbonCount")
  } else {
    const tube = count("tubeCount")
    const dupes = [...duplicates(s.innerTubeColors), ...duplicates(s.outerTubeColors)]
    if (!s.innerTubeColors.length) errors.tubeColors = "Add at least one inner-layer tube color."
    else if (dupes.length) errors.tubeColors = `Tube colors repeat within a layer: ${dupes.join(", ")}.`
    else if (tube !== null && s.innerTubeColors.length + s.outerTubeColors.length !== tube)
      errors.tubeColors = `Inner + outer colors must add up to ${tube} tubes (now ${s.innerTubeColors.length + s.outerTubeColors.length}).`
  }

  for (const f of DIMENSION_FIELDS) {
    const { min, max } = s.dimensions[f.key]
    const lo = Number(min)
    const hi = Number(max)
    if (!min.trim() || !max.trim() || !Number.isFinite(lo) || !Number.isFinite(hi) || lo < 0 || hi < 0) {
      errors.dimensions = `Enter a min and max of 0 or more for ${f.label}.`
      break
    }
    if (lo > hi) {
      errors.dimensions = `${f.label}: min is greater than max.`
      break
    }
  }

  const total = totalFibersOf(s)
  if (total !== null && total > MAX_TOTAL_FIBERS) errors.total = `At most ${MAX_TOTAL_FIBERS.toLocaleString("en-IN")} fibers per profile (this is ${total.toLocaleString("en-IN")}).`
  return errors
}

/** Only the fields that belong to the chosen layout; call after validateStructureInput passes. */
export function toStructurePayload(s: StructureInput): CableProfileStructurePayload {
  const trim = (list: string[]) => list.map((c) => c.trim())
  const physical_dimensions = (["min", "max"] as const).map((bound) =>
    DIMENSION_FIELDS.map((f) => ({ key: f.key, value: Number(s.dimensions[f.key][bound]) }))
  )
  const base = {
    cable_type: s.cable_type as CableLayout,
    fiberCount: Number(s.fiberCount),
    fiberColors: trim(s.fiberColors),
    physical_dimensions,
  }
  if (s.cable_type === "IBR") {
    return { ...base, strandCount: Number(s.strandCount), ribbonCount: Number(s.ribbonCount), strandColors: trim(s.strandColors) }
  }
  if (s.cable_type === "FLAT_RIBBON") {
    return { ...base, ribbonCount: Number(s.ribbonCount) }
  }
  return {
    ...base,
    tubeCount: Number(s.tubeCount),
    tubeColors: { innerLayer: trim(s.innerTubeColors), outerLayer: trim(s.outerTubeColors) },
  }
}

function longest(lists: (string[] | undefined)[]): string[] {
  return lists.reduce<string[]>((best, list) => (list && list.length > best.length ? list : best), [])
}

/**
 * Colour names the AI server recognises, plus the standard fill orders, taken from the built-in
 * templates. Custom names are allowed but the AI can only match colours it was trained on.
 */
function usePalette(templates: CableProfileColor[]) {
  return useMemo(() => {
    const all = new Set<string>()
    for (const t of templates) {
      for (const c of [...(t.strandColors ?? []), ...t.fiberColors, ...(t.tubeColors?.innerLayer ?? []), ...(t.tubeColors?.outerLayer ?? [])]) {
        all.add(c)
      }
    }
    const tubeTemplate = templates.reduce<CableProfileColor | null>(
      (best, t) =>
        (t.tubeColors?.innerLayer.length ?? 0) + (t.tubeColors?.outerLayer.length ?? 0) >
        (best?.tubeColors?.innerLayer.length ?? 0) + (best?.tubeColors?.outerLayer.length ?? 0)
          ? t
          : best,
      null
    )
    return {
      palette: [...all],
      fiberFill: longest(templates.map((t) => t.fiberColors)),
      strandFill: longest(templates.map((t) => t.strandColors)),
      innerTubeFill: tubeTemplate?.tubeColors?.innerLayer ?? [],
      outerTubeFill: tubeTemplate?.tubeColors?.outerLayer ?? [],
    }
  }, [templates])
}

function ColorList({
  label,
  colors,
  expected,
  palette,
  fill,
  onChange,
  error,
  disabled,
}: {
  label: string
  colors: string[]
  /** Number of colors required; null when the count is checked elsewhere (tube layers). */
  expected: number | null
  palette: string[]
  fill: string[]
  onChange: (colors: string[]) => void
  error?: string
  disabled?: boolean
}) {
  const [custom, setCustom] = useState("")
  const used = new Set(colors.map((c) => c.trim().toLowerCase()))
  const available = palette.filter((c) => !used.has(c.toLowerCase()))
  const offPalette = colors.filter((c) => !palette.some((p) => p.toLowerCase() === c.trim().toLowerCase()))
  const countMismatch = expected !== null && colors.length !== expected

  function add(color: string) {
    const value = color.trim()
    if (value && !used.has(value.toLowerCase())) onChange([...colors, value])
  }

  function addCustom() {
    add(custom)
    setCustom("")
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label>{label}</Label>
        <span className={cn("text-xs tabular-nums", countMismatch ? "text-destructive" : "text-muted-foreground")}>
          {colors.length}
          {expected !== null ? ` / ${expected}` : ""} colors
        </span>
      </div>
      <ol className="flex min-h-11 flex-wrap gap-1.5 rounded-md border border-border/60 bg-muted/25 p-2">
        {colors.length === 0 && <li className="self-center text-xs text-muted-foreground">No colors yet. Position 1 is the first fiber.</li>}
        {colors.map((color, index) => (
          <li
            key={`${color}-${index}`}
            className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-background py-0.5 pr-0.5 pl-2 text-xs"
          >
            <span className="tabular-nums text-muted-foreground">{index + 1}.</span>
            {color}
            <button
              type="button"
              className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              onClick={() => onChange(colors.filter((_, i) => i !== index))}
              disabled={disabled}
              aria-label={`Remove ${color}`}
            >
              <XIcon className="size-3" />
            </button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Select value="" onValueChange={add} disabled={disabled || available.length === 0}>
          <SelectTrigger size="sm" className="w-44">
            <SelectValue placeholder="Add a color" />
          </SelectTrigger>
          <SelectContent>
            {available.map((color) => (
              <SelectItem key={color} value={color}>
                {color}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-8 w-40"
          placeholder="Other color name"
          value={custom}
          disabled={disabled}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addCustom()
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={addCustom} disabled={disabled || !custom.trim()}>
          Add
        </Button>
        {fill.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onChange(expected !== null ? fill.slice(0, expected) : fill)}
          >
            Fill standard order
          </Button>
        )}
        {colors.length > 0 && (
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => onChange([])}>
            Clear
          </Button>
        )}
      </div>
      {offPalette.length > 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Not a color the AI was trained on: {offPalette.join(", ")}. Fibers with these colors won&apos;t be matched automatically.
        </p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function CountField({
  id,
  label,
  value,
  error,
  disabled,
  onChange,
}: {
  id: string
  label: string
  value: string
  error?: string
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label} <span className="text-destructive">*</span>
      </Label>
      <Input id={id} type="number" min={1} max={MAX_COUNT} step={1} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

/** Fiber layout, colour order and physical dimension limits of a cable profile. */
export function StructureEditor({
  value,
  onChange,
  templates,
  errors,
  disabled,
}: {
  value: StructureInput
  onChange: (next: StructureInput) => void
  templates: CableProfileColor[]
  errors: StructureErrors
  disabled?: boolean
}) {
  const { palette, fiberFill, strandFill, innerTubeFill, outerTubeFill } = usePalette(templates)
  const set = (next: Partial<StructureInput>) => onChange({ ...value, ...next })
  const total = totalFibersOf(value)
  const fiberCount = toCount(value.fiberCount)
  const tubeCount = toCount(value.tubeCount)
  const perUnit = value.cable_type === "MULTI_TUBE" ? "tube" : "ribbon"

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="structure-layout">
            Fiber layout <span className="text-destructive">*</span>
          </Label>
          <Select value={value.cable_type} onValueChange={(v) => set({ cable_type: v as CableLayout })} disabled={disabled}>
            <SelectTrigger id="structure-layout" className="w-full">
              <SelectValue placeholder="Select layout" />
            </SelectTrigger>
            <SelectContent>
              {CABLE_LAYOUTS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.cable_type && <p className="text-xs text-destructive">{errors.cable_type}</p>}
        </div>
        <div className="flex items-end">
          <p className="text-sm text-muted-foreground">
            Total fibers:{" "}
            <span className="font-semibold text-foreground tabular-nums">{total === null ? "–" : total.toLocaleString("en-IN")}</span>
          </p>
        </div>
      </div>

      {value.cable_type && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {value.cable_type === "IBR" && (
              <CountField id="strand-count" label="Strands" value={value.strandCount} error={errors.strandCount} disabled={disabled} onChange={(v) => set({ strandCount: v })} />
            )}
            {value.cable_type !== "MULTI_TUBE" && (
              <CountField
                id="ribbon-count"
                label={value.cable_type === "IBR" ? "Ribbons per strand" : "Ribbons"}
                value={value.ribbonCount}
                error={errors.ribbonCount}
                disabled={disabled}
                onChange={(v) => set({ ribbonCount: v })}
              />
            )}
            {value.cable_type === "MULTI_TUBE" && (
              <CountField id="tube-count" label="Tubes" value={value.tubeCount} error={errors.tubeCount} disabled={disabled} onChange={(v) => set({ tubeCount: v })} />
            )}
            <CountField
              id="fiber-count"
              label={`Fibers per ${perUnit}`}
              value={value.fiberCount}
              error={errors.fiberCount}
              disabled={disabled}
              onChange={(v) => set({ fiberCount: v })}
            />
          </div>
          {errors.total && <p className="text-xs text-destructive">{errors.total}</p>}

          {value.cable_type === "IBR" && (
            <ColorList
              label="Strand colors"
              colors={value.strandColors}
              expected={toCount(value.strandCount)}
              palette={palette}
              fill={strandFill}
              onChange={(strandColors) => set({ strandColors })}
              error={errors.strandColors}
              disabled={disabled}
            />
          )}

          {value.cable_type === "MULTI_TUBE" && (
            <div className="space-y-3 rounded-xl border border-border/60 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-medium">Tube colors</p>
                <span className="text-xs tabular-nums text-muted-foreground">
                  Inner + outer: {value.innerTubeColors.length + value.outerTubeColors.length}
                  {tubeCount !== null ? ` / ${tubeCount}` : ""} tubes
                </span>
              </div>
              <ColorList
                label="Inner layer"
                colors={value.innerTubeColors}
                expected={null}
                palette={palette}
                fill={innerTubeFill}
                onChange={(innerTubeColors) => set({ innerTubeColors })}
                disabled={disabled}
              />
              <ColorList
                label="Outer layer"
                colors={value.outerTubeColors}
                expected={null}
                palette={palette}
                fill={outerTubeFill}
                onChange={(outerTubeColors) => set({ outerTubeColors })}
                disabled={disabled}
              />
              {errors.tubeColors && <p className="text-xs text-destructive">{errors.tubeColors}</p>}
            </div>
          )}

          <ColorList
            label={`Fiber colors (per ${perUnit})`}
            colors={value.fiberColors}
            expected={fiberCount}
            palette={palette}
            fill={fiberFill}
            onChange={(fiberColors) => set({ fiberColors })}
            error={errors.fiberColors}
            disabled={disabled}
          />
        </>
      )}

      <div className="space-y-2">
        <Label>
          Physical dimensions <span className="text-destructive">*</span>
        </Label>
        <div className="overflow-x-auto">
          <div className="grid min-w-[560px] grid-cols-[4rem_repeat(6,minmax(0,1fr))] items-center gap-2">
            <span />
            {DIMENSION_FIELDS.map((f) => (
              <span key={f.key} className="text-xs font-medium text-muted-foreground">
                {f.label}
              </span>
            ))}
            {(["min", "max"] as const).map((bound) => (
              <div key={bound} className="contents">
                <span className="text-xs font-medium text-muted-foreground">{bound === "min" ? "Min" : "Max"}</span>
                {DIMENSION_FIELDS.map((f) => (
                  <Input
                    key={f.key}
                    type="number"
                    min={0}
                    step="0.01"
                    aria-label={`${f.label} ${bound}`}
                    value={value.dimensions[f.key][bound]}
                    disabled={disabled}
                    onChange={(e) =>
                      set({ dimensions: { ...value.dimensions, [f.key]: { ...value.dimensions[f.key], [bound]: e.target.value } } })
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        {errors.dimensions && <p className="text-xs text-destructive">{errors.dimensions}</p>}
      </div>
    </div>
  )
}
