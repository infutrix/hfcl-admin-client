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

import type { CableProfile } from "@/lib/schema/cable-profile.schema"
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
              <h1 className="text-xl font-semibold">{currentProfile.cable_profile_name}</h1>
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
        <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Profile Details</h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Profile ID" value={String(currentProfile.id)} mono />
            <DetailItem label="Cable Type ID" value={String(currentProfile.cable_type?.id ?? "-")} mono />
            <DetailItem label="Created" value={formatDate(currentProfile.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(currentProfile.modified_at)} />
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Audit Info</h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Created By" value={String(currentProfile.created_by?.id ?? "-")} mono />
            <DetailItem label="Modified By" value={String(currentProfile.modified_by?.id ?? "-")} mono />
            <DetailItem label="Deleted" value={currentProfile.deleted ? "Yes" : "No"} />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Attributes</h2>
        <Separator />
        <div className="space-y-3">
          {(currentProfile.attributes ?? []).map((attribute, index) => {
            const isRibbonAttribute = attribute.attribute_name.trim().toLowerCase() === "ribbon"
            const ribbonMeta = isRibbonAttribute ? parseRibbonAttributeMeta(attribute.attribute_colors) : null

            return (
              <div key={`${attribute.attribute_name}-${index}`} className="rounded-xl border border-border/60 p-4 space-y-3">
                <p className="text-sm font-medium">{attribute.attribute_name}</p>

                {ribbonMeta ? (
                  <div className="grid grid-cols-1 gap-3">
                    <div className="space-y-1.5">
                      <Label>Count</Label>
                      <Input value={ribbonMeta.count} readOnly />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-4 text-sm">
                    <span>Count: {attribute.attribute_color_count}</span>
                    <span>{attribute.attribute_markings ? "Markings: Yes" : "Markings: No"}</span>
                    <span className="truncate">{attribute.attribute_colors ?? "-"}</span>
                    <span>{attribute.attribute_marking_value ?? "-"}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Wavelength Configs</h2>
        <Separator />
        {!currentProfile.wavelength_configs?.length ? (
          <p className="text-sm text-muted-foreground">No wavelength configs attached.</p>
        ) : (
          <div className="space-y-3">
            {currentProfile.wavelength_configs.map((config, index) => (
              <div key={`${config.wavelength_id}-${index}`} className="grid grid-cols-6 gap-4 text-sm">
                <span>Wavelength ID: {config.wavelength_id}</span>
                <span>Wavelength: {config.wavelength}</span>
                <span>GRI: {config.gri}</span>
                <span>Min: {config.minAttenuation}</span>
                <span>Max: {config.maxAttenuation}</span>
                <span>{config.unit}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
