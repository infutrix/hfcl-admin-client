"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import { useBatchCableProfile, useSavedBatchFiberTesting } from "@/lib/hooks/use-batch-cables"
import type { BaseFiberRow, Header } from "@/lib/schema/batch-fiber-testing.schema"
import type { BatchCableProfile } from "@/lib/schema/batch-cable.schema"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { VerificationBadge, verifierName, VerifyBatchButton } from "./verification"

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

function StatusBadge({ status }: { status: BatchCableProfile["status"] }) {
  return (
    <Badge
      variant="outline"
      className={
        status
          ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
          : "border-border bg-muted/30 text-muted-foreground"
      }
    >
      {status ? "Active" : "Inactive"}
    </Badge>
  )
}

function DetailItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  )
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "")
}

function extractWavelength(value: string): string | null {
  const match = value.match(/\d{3,4}/)
  return match ? match[0] : null
}

function resolveCellValue(row: BaseFiberRow, header: Header): string {
  const rowRecord = row as unknown as Record<string, unknown>

  if (header.key in rowRecord && rowRecord[header.key] !== undefined && rowRecord[header.key] !== null) {
    return String(rowRecord[header.key])
  }

  const normalizedCandidates: Record<string, string> = {
    fiberno: String(row.fiber_number),
    fibernumber: String(row.fiber_number),
    strand: row.attribute1_value,
    ribbon: row.attribute2_value,
    fiber: row.attribute3_value ?? "-",
  }

  const normalizedHeader = normalizeKey(header.key)
  const normalizedLabel = normalizeKey(header.label)

  if (normalizedCandidates[normalizedHeader]) return normalizedCandidates[normalizedHeader]
  if (normalizedCandidates[normalizedLabel]) return normalizedCandidates[normalizedLabel]

  const headerWave = extractWavelength(header.key) ?? extractWavelength(header.label)
  if (headerWave) {
    const wavelengthCell = row.fiber_wavelengths.find((entry) => {
      const cellWave = extractWavelength(entry.wavelength_nm)
      return cellWave === headerWave
    })

    if (wavelengthCell) {
      return wavelengthCell.measured_value || "-"
    }
  }

  return "-"
}

type AttributeValueKey = "attribute1_value" | "attribute2_value" | "attribute3_value"

type FilterConfig = {
  label: string
  valueKey: AttributeValueKey
  values: string[]
}

function FilterRow({
  label,
  values,
  selected,
  onChange,
}: {
  label: string
  values: readonly string[]
  selected: string | null
  onChange: (value: string | null) => void
}) {
  if (!values.length) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
          selected === null
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-muted/30 text-muted-foreground hover:bg-muted"
        }`}
      >
        All
      </button>
      {values.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(selected === value ? null : value)}
          className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
            selected === value
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-muted/30 text-muted-foreground hover:bg-muted"
          }`}
        >
          {value}
        </button>
      ))}
    </div>
  )
}

export function BatchCableViewPage({ profileId }: { profileId: string }) {
  const router = useRouter()
  const { data: profile, isLoading, isError, error } = useBatchCableProfile(profileId)
  const {
    data: savedFiberTestingData,
    error: savedFiberTestingError,
    isError: isSavedFiberTestingError,
    isLoading: isSavedFiberTestingLoading,
  } = useSavedBatchFiberTesting(profileId)
  const [selectedFilters, setSelectedFilters] = useState<Record<AttributeValueKey, string | null>>({
    attribute1_value: null,
    attribute2_value: null,
    attribute3_value: null,
  })

  useEffect(() => {
    if (savedFiberTestingData) {
      console.log("[BatchFiberTesting] saved data", savedFiberTestingData)
    }
  }, [savedFiberTestingData])

  useEffect(() => {
    if (isSavedFiberTestingError) {
      console.error("[BatchFiberTesting] failed to fetch saved data", savedFiberTestingError)
    }
  }, [isSavedFiberTestingError, savedFiberTestingError])

  const headers = savedFiberTestingData?.headers ?? []
  const rows = savedFiberTestingData?.rows ?? []

  const filterConfigs = useMemo<FilterConfig[]>(() => {
    const candidates: Array<{ nameKey: keyof BaseFiberRow; valueKey: AttributeValueKey }> = [
      { nameKey: "attribute1_name", valueKey: "attribute1_value" },
      { nameKey: "attribute2_name", valueKey: "attribute2_value" },
      { nameKey: "attribute3_name", valueKey: "attribute3_value" },
    ]

    return candidates
      .map(({ nameKey, valueKey }) => {
        const label = rows
          .map((row) => row[nameKey])
          .find((name) => typeof name === "string" && name.trim().length > 0)

        const normalizedLabel = typeof label === "string" ? normalizeKey(label) : ""
        if (normalizedLabel === "fiber") {
          return null
        }

        const values = Array.from(
          new Set(
            rows
              .map((row) => row[valueKey])
              .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
          )
        )

        if (!label || values.length === 0) {
          return null
        }

        return {
          label,
          valueKey,
          values,
        }
      })
      .filter((config): config is FilterConfig => config !== null)
  }, [rows])

  useEffect(() => {
    setSelectedFilters((prev) => {
      const next = { ...prev }
      let changed = false

      for (const key of ["attribute1_value", "attribute2_value", "attribute3_value"] as const) {
        const config = filterConfigs.find((item) => item.valueKey === key)
        const selected = prev[key]

        if (!config || (selected !== null && !config.values.includes(selected))) {
          if (next[key] !== null) {
            next[key] = null
            changed = true
          }
        }
      }

      return changed ? next : prev
    })
  }, [filterConfigs])

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      return filterConfigs.every((config) => {
        const selected = selectedFilters[config.valueKey]
        if (selected === null) return true
        return row[config.valueKey] === selected
      })
    })
  }, [rows, filterConfigs, selectedFilters])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading batch cable profile details...</p>
      </div>
    )
  }

  if (isError || !profile) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isError ? getErrorMessage(error, "Batch cable profile not found.") : "Batch cable profile not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/batch-cable">Back to Batch Cable Profiles</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/batch-cable" className="transition-colors hover:text-foreground">
          Batch Cable Profiles
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="max-w-xs truncate font-medium text-foreground">{profile.batch_name}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold">{profile.batch_name}</h1>
              <StatusBadge status={profile.status} />
              <VerificationBadge verifiedBy={verifierName(profile.verified_by)} verifiedAt={profile.verified_at} />
            </div>
            <p className="mt-0.5 font-mono text-sm text-muted-foreground">#{profile.id}</p>
          </div>
        </div>
        <VerifyBatchButton sessionId={profile.id} batchName={profile.batch_name} verified={!!profile.verified_by} />
      </div>

      <div className="rounded-2xl border-2 border-border/70 bg-card p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Info</h2>
        <Separator className="my-4" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DetailItem label="Batch" value={profile.batch_name} />
          <DetailItem label="Cable Type" value={profile.cable_type?.name ?? "-"} />
          <DetailItem label="Profile" value={profile.cable_profile?.cable_profile_name ?? "-"} />
          <DetailItem label="Customer" value={profile.customer?.name ?? "-"} />
          <DetailItem label="SFG Stage" value={profile.sfg_stage?.name ?? "-"} />
          <DetailItem label="Drum Number" value={profile.drum_number} mono />
          <DetailItem label="Fiber Type" value={profile.fiber_type} />
          <DetailItem label="Last Updated" value={formatDate(profile.modified_at)} />
          <DetailItem
            label="Verified By"
            value={
              profile.verified_by
                ? `${verifierName(profile.verified_by)}${profile.verified_at ? ` · ${formatDate(profile.verified_at)}` : ""}`
                : "Not verified"
            }
          />
        </div>
      </div>

      <div className="rounded-2xl border-2 border-border/70 bg-card p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fiber Testing Table</h2>
          <Badge variant="secondary">{filteredRows.length} / {rows.length} rows</Badge>
        </div>

        <div className="mb-4 flex flex-col gap-2">
          {filterConfigs.map((config) => (
            <FilterRow
              key={config.valueKey}
              label={config.label}
              values={config.values}
              selected={selectedFilters[config.valueKey]}
              onChange={(value) => {
                setSelectedFilters((prev) => ({
                  ...prev,
                  [config.valueKey]: value,
                }))
              }}
            />
          ))}
        </div>

        {isSavedFiberTestingLoading && (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading saved fiber testing data...</p>
        )}

        {isSavedFiberTestingError && (
          <p className="py-10 text-center text-sm text-destructive">
            {getErrorMessage(savedFiberTestingError, "Failed to load saved fiber testing data.")}
          </p>
        )}

        {!isSavedFiberTestingLoading && !isSavedFiberTestingError && (
          <div className="overflow-hidden rounded-xl border border-border/70">
            <div className="max-h-[70vh] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    {headers.map((header) => (
                      <TableHead key={header.key} className="sticky top-0 bg-muted/70 text-xs font-semibold uppercase">
                        {header.label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.length > 0 ? (
                    filteredRows.map((row) => (
                      <TableRow key={row.id}>
                        {headers.map((header) => (
                          <TableCell key={`${row.id}-${header.key}`} className="text-sm">
                            {resolveCellValue(row, header)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={Math.max(headers.length, 1)} className="h-24 text-center text-muted-foreground">
                        No fiber testing rows found for selected filters.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
