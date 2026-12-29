"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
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

import type { User } from "@/lib/schema/user-dummy.schema"
import type { ApiUser } from "@/lib/schema/user.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { usePlants } from "@/lib/hooks/use-plants"
import {
  useDeleteUser,
  useUpdateUser,
  useUser,
  useUserRoles,
} from "@/lib/hooks/use-users"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  if (!iso) return "-"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function cleanText(value: unknown, fallback = "-"): string {
  if (value === null || value === undefined) return fallback
  const text = String(value).trim()
  if (!text) return fallback
  const normalized = text.toLowerCase()
  if (normalized === "null" || normalized === "undefined") return fallback
  return text
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: User["status"] }) {
  return (
    <Badge
      variant="outline"
      className={
        status === "active"
          ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
          : "border-border bg-muted/30 text-muted-foreground"
      }
    >
      {status === "active" ? "Active" : "Inactive"}
    </Badge>
  )
}

function RoleBadge({ role }: { role: User["role_name"] }) {
  const colorMap: Record<string, string> = {
    "it admin": "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
    "central auditor": "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-400",
    "plant supervisor": "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400",
    "plant operator": "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-400",
    "qc inspector": "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
    admin: "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
  }
  const badgeClass =
    colorMap[role.toLowerCase()] ?? "border-border bg-muted/30 text-muted-foreground"
  return (
    <Badge variant="outline" className={badgeClass}>
      {role}
    </Badge>
  )
}

function mapApiUser(apiUser: ApiUser, roleById: Map<number, string>): User {
  const roleName = apiUser.userRole?.role ?? roleById.get(apiUser.role_id) ?? `Role ${apiUser.role_id}`
  return {
    id: String(apiUser.id),
    first_name: cleanText(apiUser.first_name, "User"),
    last_name: cleanText(apiUser.last_name, "-"),
    email: cleanText(apiUser.email),
    role_id: apiUser.role_id,
    role_name: cleanText(roleName),
    plant_id: apiUser.plant_id,
    status: apiUser.status,
    created_at: cleanText(apiUser.created_at, ""),
    modified_at: cleanText(apiUser.modified_at, ""),
  }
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

// ─── Component ────────────────────────────────────────────────────────────────

export function UserViewPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { data: apiUser, isLoading: isUserLoading, isError: isUserError, error: userError } = useUser(params.id)
  const { data: roles = [], isLoading: isRolesLoading } = useUserRoles()
  const { data: plants = [], isLoading: isPlantsLoading } = usePlants()
  const updateUserMutation = useUpdateUser()
  const deleteUserMutation = useDeleteUser({
    onSuccess: () => {
      router.push("/user-management")
    },
  })

  const isLoading = isUserLoading || isRolesLoading || isPlantsLoading

  const roleMap = useMemo(() => new Map<number, string>(roles.map((role) => [role.id, role.role])), [roles])

  const user = useMemo<User | null>(() => {
    if (!apiUser) return null
    return mapApiUser(apiUser, roleMap)
  }, [apiUser, roleMap])

  const getPlantName = useMemo(() => {
    const map = new Map(plants.map((plant) => [plant.id, plant.plant_name]))
    return (plantId: number) => cleanText(map.get(plantId), "No plant mapped")
  }, [plants])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading user details...</p>
      </div>
    )
  }

  if (isUserError || !user) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isUserError ? getErrorMessage(userError, "User not found.") : "User not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/user-management">Back to User Management</Link>
        </Button>
      </div>
    )
  }

  async function handleToggleStatus() {
    if (!user) return
    updateUserMutation.mutate({
      id: user.id,
      data: {
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role_id: user.role_id,
        plant_id: user.plant_id,
        status: user.status === "active" ? "inactive" : "active",
      },
    })
  }

  function handleDelete() {
    if (!user) return
    toast.warning(`Delete "${user.first_name} ${user.last_name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => {
          deleteUserMutation.mutate(user.id)
        },
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/user-management" className="hover:text-foreground transition-colors">
          User Management
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium truncate max-w-xs">
          {user.first_name} {user.last_name}
        </span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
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
            <div className="flex items-center gap-2.5">
              <h1 className="text-[1.625rem] leading-tight font-semibold">{user.first_name} {user.last_name}</h1>
              <StatusBadge status={user.status} />
              <RoleBadge role={user.role_name} />
            </div>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">
              {user.id} · Role ID {user.role_id}
            </p>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleToggleStatus}>
            {user.status === "active" ? (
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
          <Button
            size="sm"
            onClick={() => router.push(`/user-management/${user.id}/edit`)}
          >
            <PencilIcon />
            Edit
          </Button>
        </div>
      </div>

      {/* Details grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Identity card */}
        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Account Identity
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="System ID" value={user.id} mono />
            <DetailItem label="Role" value={user.role_name} />
            <DetailItem label="Created" value={formatDate(user.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(user.modified_at)} />
          </div>
        </div>

        {/* Contact & Access card */}
        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Contact &amp; Access
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Email (Primary Login)" value={user.email} />
            {user.plant_id && (
              <div className="col-span-2">
              <DetailItem
                label="Assigned Plant"
                value={getPlantName(user.plant_id)}
              />
            </div>
            )}
          </div>
        </div>
      </div>

      {user.status === "inactive" && (
        <p className="text-xs text-muted-foreground">
          * This user account is currently inactive and cannot log in. Activate it to restore access.
        </p>
      )}
    </div>
  )
}
