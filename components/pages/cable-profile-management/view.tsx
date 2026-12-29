"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"
import {
  ArrowLeftIcon,
  PencilIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
  ChevronRightIcon,
} from "lucide-react"

import type { CableProfile, CableProfileAttribute, CableProfileColor } from "@/lib/schema/cable-profile.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCableProfile,
  useDeleteCableProfile,
  useUpdateCableProfile,
} from "@/lib/hooks/use-cable-profiles"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingState } from "@/components/ui/loading-state"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

/** "0.300" -> "0.3"; empty for null/blank. */
function formatDecimal(value: number | string | null | undefined): string {
  if (value === null || value === undefined || String(value).trim() === "") return ""
  const parsed = Number(value)
  return Number.isFinite(parsed) ? String(parsed) : String(value)
}

function formatDate(iso?: string): string {
  if (!iso) return "-"
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

function StatusBadge({ status }: { status: CableProfile["status"] }) {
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

function DetailItem({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  )
}

function deriveAttributesFromColorProfile(colorProfile: CableProfileColor): CableProfileAttribute[] {
  const rows: CableProfileAttribute[] = []

  if (colorProfile.strandCount && colorProfile.strandColors?.length) {
    rows.push({
      attribute_name: "Strand",
      attribute_color_count: colorProfile.strandCount,
      attribute_colors: colorProfile.strandColors.join(", "),
      attribute_markings: false,
      attribute_marking_value: "",
    })
  }

  if (colorProfile.ribbonCount) {
    rows.push({
      attribute_name: "Ribbon",
      attribute_color_count: 0,
      attribute_colors: `Count: ${colorProfile.ribbonCount}`,
      attribute_markings: false,
      attribute_marking_value: "",
    })
  }

  if (colorProfile.tubeCount) {
    const innerLayer = colorProfile.tubeColors?.innerLayer ?? []
    const outerLayer = colorProfile.tubeColors?.outerLayer ?? []
    const tubeColors = [...innerLayer, ...outerLayer]

    rows.push({
      attribute_name: "Tube",
      attribute_color_count: tubeColors.length,
      attribute_colors: tubeColors.join(", "),
      attribute_markings: false,
      attribute_marking_value: "",
    })
  }

  if (colorProfile.fiberCount && colorProfile.fiberColors?.length) {
    rows.push({
      attribute_name: "Fiber",
      attribute_color_count: colorProfile.fiberCount,
      attribute_colors: colorProfile.fiberColors.join(", "),
      attribute_markings: false,
      attribute_marking_value: "",
    })
  }

  return rows
}

function getDisplayAttributes(profile: CableProfile): CableProfileAttribute[] {
  if (profile.attributes?.length) return profile.attributes

  const colorProfile = (profile as CableProfile & { colorProfile?: CableProfileColor }).colorProfile
  return colorProfile ? deriveAttributesFromColorProfile(colorProfile) : []
}

function normalizeAttributeName(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
}

function parseColorEntries(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
}

function parseRibbonAttributeMeta(value?: string | null): { count: string } | null {
  const normalized = (value ?? "").trim()
  if (!normalized) return null

  const countMatch = normalized.match(/count\s*:\s*([^,]+)/i)
  if (!countMatch) return null

  return {
    count: (countMatch?.[1] ?? "").trim(),
  }
}

export function CableProfileViewPage({ profileId }: { profileId: string }) {
  const router = useRouter()
  const { data: profile, isLoading, isError, error, refetch } = useCableProfile(profileId)
  const updateMutation = useUpdateCableProfile()
  const deleteMutation = useDeleteCableProfile({
    onSuccess: () => {
      router.push("/cable-profile-management")
    },
  })

  if (isLoading) {
    return <LoadingState title="Loading cable profile" description="Fetching cable profile details..." withSkeleton={false} />
  }

  if (isError || !profile) {
    return (
      <div className="space-y-4">
        <ErrorState
          description={
            isError
              ? getErrorMessage(error, "We couldn't load cable profile details.")
              : "Cable profile not found."
          }
          onRetry={() => {
            void refetch()
          }}
        />
        <Button variant="outline" asChild>
          <Link href="/cable-profile-management">Back to Registry</Link>
        </Button>
      </div>
    )
  }

  const currentProfile = profile

  function handleToggleStatus() {
    updateMutation.mutate({
      id: currentProfile.id,
      data: { status: !currentProfile.status },
    })
  }

  function handleDelete() {
    toast.warning(`Delete "${currentProfile.cable_profile_name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => deleteMutation.mutate(currentProfile.id),
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/cable-profile-management" className="hover:text-foreground transition-colors">
          Cable Profile Registry
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium truncate max-w-xs">{currentProfile.cable_profile_name}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[1.625rem] leading-tight font-semibold">{currentProfile.cable_profile_name}</h1>
              <StatusBadge status={currentProfile.status} />
            </div>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">#{currentProfile.id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleToggleStatus}>
            {currentProfile.status ? (
              <>
                <PowerOffIcon />
                Deactivate
              </>
            ) : (
              <>
                <PowerIcon />
                Activate
              </>
            )}
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2Icon />
            Delete
          </Button>
          <Button size="sm" onClick={() => router.push(`/cable-profile-management/${currentProfile.id}/edit`)}>
            <PencilIcon />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Profile Details</h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Profile ID" value={String(currentProfile.id)} mono />
            <DetailItem label="Cable Type ID" value={String(currentProfile.cable_type?.id ?? "-")} mono />
            <DetailItem label="Created" value={formatDate(currentProfile.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(currentProfile.modified_at)} />
          </div>
        </div>

        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Audit Info</h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Created By" value={String(currentProfile.created_by?.id ?? "-")} mono />
            <DetailItem label="Modified By" value={String(currentProfile.modified_by?.id ?? "-")} mono />
            <DetailItem label="Deleted" value={currentProfile.deleted ? "Yes" : "No"} />
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Attributes</h2>
        <Separator />
        <div className="space-y-4">
          {getDisplayAttributes(currentProfile).map((attribute, index) => {
            const hasColorCount = attribute.attribute_color_count > 0
            const showMarkingValue = attribute.attribute_markings
            const isRibbonAttribute = normalizeAttributeName(attribute.attribute_name) === "ribbon"
            const ribbonMeta = isRibbonAttribute ? parseRibbonAttributeMeta(attribute.attribute_colors) : null
            const detailFieldCount = (hasColorCount ? 1 : 0) + (showMarkingValue ? 1 : 0)
            const colorGroups = attribute.attribute_colors
              ? [{ label: "", colors: parseColorEntries(attribute.attribute_colors) }]
              : []

            return (
              <div key={`${attribute.attribute_name}-${index}`} className="rounded-xl border border-border/60 p-4 space-y-3">
                <div className="space-y-1.5">
                  {hasColorCount ? (
                    <>
                      <Label>{attribute.attribute_name} Color Count</Label>
                      <Input type="number" value={attribute.attribute_color_count} readOnly />
                    </>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{attribute.attribute_name}</p>
                      {ribbonMeta ? (
                        <div className="grid grid-cols-1 gap-3 pt-1">
                          <div className="space-y-1.5">
                            <Label>Count</Label>
                            <Input value={ribbonMeta.count} readOnly />
                          </div>
                        </div>
                      ) : attribute.attribute_colors ? (
                        <p className="text-xs text-muted-foreground">{attribute.attribute_colors}</p>
                      ) : null}
                    </div>
                  )}
                </div>

                {detailFieldCount > 0 && (
                  <div className={`grid ${detailFieldCount > 1 ? "grid-cols-2" : "grid-cols-1"} gap-4`}>
                    {hasColorCount && (
                      <div className="space-y-1.5">
                        <Label>Colors</Label>
                        <div className="rounded-md border border-border/60 bg-muted/25 p-3">
                          <div className="max-h-40 space-y-3 overflow-y-auto pr-1">
                            {colorGroups.map((group, groupIndex) => (
                              <div key={`${attribute.attribute_name}-group-${group.label || groupIndex}`} className="space-y-1.5">
                                {group.label ? (
                                  <p className="text-xs font-medium text-muted-foreground">{group.label}</p>
                                ) : null}
                                <div className="flex flex-wrap gap-1.5">
                                  {group.colors.map((color, colorIndex) => (
                                    <span
                                      key={`${attribute.attribute_name}-${group.label || "default"}-${color}-${colorIndex}`}
                                      className="inline-flex items-center rounded-md border border-border/70 bg-background px-2 py-1 text-xs"
                                    >
                                      {color}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Expected up to {attribute.attribute_color_count} color entries.
                        </p>
                      </div>
                    )}

                    {showMarkingValue && (
                      <div className="space-y-1.5">
                        <Label>Marking Value</Label>
                        <Input value={attribute.attribute_marking_value ?? ""} readOnly />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Wavelengths</h2>
        <Separator />
        {!currentProfile.wavelength_configs?.length ? (
          <p className="text-sm text-muted-foreground">No wavelengths set for this profile.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Wavelength (nm)</TableHead>
                <TableHead>IOR</TableHead>
                <TableHead>Min Attn</TableHead>
                <TableHead>Max Attn</TableHead>
                <TableHead>Unit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentProfile.wavelength_configs.map((config) => {
                // Legacy rows may still be linked to the old global wavelength for empty values.
                const legacy = config.cable_wavelength ?? null
                return (
                  <TableRow key={config.id}>
                    <TableCell className="font-medium">{config.wavelength || legacy?.value || "-"}</TableCell>
                    <TableCell>{formatDecimal(config.gri) || formatDecimal(legacy?.gri)}</TableCell>
                    <TableCell>{formatDecimal(config.min_attenuation ?? legacy?.min_attenuation) || "No limit"}</TableCell>
                    <TableCell>{formatDecimal(config.max_attenuation ?? legacy?.max_attenuation) || "No limit"}</TableCell>
                    <TableCell>{config.unit || legacy?.unit}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
