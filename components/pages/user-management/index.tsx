"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table"
import { toast } from "sonner"
import {
  DownloadIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  ArrowUpDownIcon,
  EyeIcon,
  PencilIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
  AlertTriangleIcon,
} from "lucide-react"

import type { User } from "@/lib/schema/user-dummy.schema"
import type { ApiUser } from "@/lib/schema/user.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { usePlants } from "@/lib/hooks/use-plants"
import { useDeleteUser, useUpdateUser, useUserRoles, useUsers } from "@/lib/hooks/use-users"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { LoadingState } from "@/components/ui/loading-state"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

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
  const normalizedRole = (role ?? "Unknown Role").toLowerCase()
  const badgeClass =
    colorMap[normalizedRole] ?? "border-border bg-muted/30 text-muted-foreground"
  return (
    <Badge variant="outline" className={badgeClass}>
      {role ?? "Unknown Role"}
    </Badge>
  )
}

function mapApiUser(apiUser: ApiUser, roleById: Map<number, string>): User {
  const rawUser = apiUser as ApiUser & {
    plantId?: number | string
    plant?: { id?: number | string }
  }

  const resolvedPlantId =
    rawUser.plant_id ?? rawUser.plantId ?? rawUser.plant?.id ?? 0
  const normalizedPlantId =
    typeof resolvedPlantId === "string" ? Number(resolvedPlantId) : resolvedPlantId

  return {
    id: String(apiUser?.id ?? ""),
    first_name: apiUser?.first_name ?? "Unknown",
    last_name: apiUser?.last_name ?? "User",
    email: apiUser?.email ?? "-",
    role_id: apiUser?.role_id ?? 0,
    role_name: apiUser?.userRole?.role ?? roleById.get(apiUser?.role_id ?? 0) ?? `Role ${apiUser?.role_id ?? "-"}`,
    plant_id: Number.isFinite(normalizedPlantId) ? normalizedPlantId : 0,
    status: apiUser?.status ?? "inactive",
    created_at: apiUser?.created_at ?? "",
    modified_at: apiUser?.modified_at ?? "",
  }
}

function getRouteUserId(user: User): string | null {
  const id = String(user.id ?? "").trim()
  return id.length > 0 ? id : null
}

interface RowActionsProps {
  user: User
  onView: (user: User) => void
  onEdit: (user: User) => void
  onToggleStatus: (user: User) => void
  onDelete: (user: User) => void
}

function RowActions({ user, onView, onEdit, onToggleStatus, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onView(user)}>
          <EyeIcon />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(user)}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onToggleStatus(user)}>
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
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDelete(user)}
        >
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type StatusFilter = "all" | "active" | "inactive"

type SessionUser = {
  role_id?: unknown
  role_name?: unknown
  role_identifier?: unknown
}

function parseSessionUserFromCookie(): SessionUser | null {
  if (typeof document === "undefined") return null

  const userCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("user="))

  if (!userCookie) return null

  const encodedValue = userCookie.slice("user=".length)

  try {
    return JSON.parse(decodeURIComponent(encodedValue)) as SessionUser
  } catch {
    return null
  }
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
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

function getStoredPlantId(): string {
  if (typeof window === "undefined") return ""
  return normalizeNumericString(window.localStorage.getItem("plant_id"))
}

function isPlantSupervisorSession(user: SessionUser | null): boolean {
  if (!user) return false

  const roleName = normalizeText(user.role_name).toLowerCase()
  const roleIdentifier = normalizeText(user.role_identifier).toLowerCase()

  return roleName === "plant supervisor" || roleIdentifier === "plant_supervisor"
}

// ─── Summary card ─────────────────────────────────────────────────────────────

function SummaryCard({
  label,
  value,
  highlight,
}: {
  label: string
  value: number
  highlight?: "green"
}) {
  return (
    <div className="rounded-xl bg-card shadow-card ring-1 ring-border px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold ${
          highlight === "green" ? "text-green-600 dark:text-green-400" : ""
        }`}
      >
        {value}
      </p>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function UserManagement() {
  const router = useRouter()
  const sessionUser = useMemo(() => parseSessionUserFromCookie(), [])
  const currentUserPlantId = useMemo(() => getStoredPlantId(), [])
  const isPlantSupervisor = useMemo(
    () => isPlantSupervisorSession(sessionUser),
    [sessionUser]
  )
  const {
    data: apiUsers = [],
    isLoading: isUsersLoading,
    isError: isUsersError,
    error: usersError,
    refetch: refetchUsers,
  } = useUsers()
  const {
    data: userRoles = [],
    isLoading: isRolesLoading,
    isError: isRolesError,
    error: rolesError,
    refetch: refetchRoles,
  } = useUserRoles()
  const {
    data: plants = [],
    isLoading: isPlantsLoading,
    isError: isPlantsError,
    error: plantsError,
    refetch: refetchPlants,
  } = usePlants()
  const updateUserMutation = useUpdateUser()
  const deleteUserMutation = useDeleteUser()

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])
  const [userToDelete, setUserToDelete] = useState<User | null>(null)

  const isLoading = isUsersLoading || isRolesLoading || isPlantsLoading
  const isError = isUsersError || isRolesError || isPlantsError
  const combinedError = usersError ?? rolesError ?? plantsError

  const roleById = useMemo(() => {
    return new Map(userRoles.map((role) => [role.id, role.role]))
  }, [userRoles])

  const users = useMemo<User[]>(() => apiUsers.map((user) => mapApiUser(user, roleById)), [apiUsers, roleById])

  const getPlantName = useMemo(() => {
    const map = new Map<number, string>()

    for (const plant of plants) {
      const rawPlant = plant as { id?: number | string; plant_id?: number | string; plant_name?: string; name?: string }
      const resolvedId = rawPlant.id ?? rawPlant.plant_id
      const normalizedId = typeof resolvedId === "string" ? Number(resolvedId) : resolvedId
      const name = rawPlant.plant_name ?? rawPlant.name

      if (!Number.isFinite(normalizedId) || !name) continue
      map.set(Number(normalizedId), name)
    }

    return (plantId: number) => {
      if (!Number.isFinite(plantId) || plantId <= 0) return "Unassigned"
      return map.get(plantId) ?? `Plant ${plantId}`
    }
  }, [plants])

  const getUserPlantLabel = useMemo(() => {
    return (user: User) => {
      const plantId = typeof user.plant_id === "number" ? user.plant_id : Number(user.plant_id)
      if (!Number.isFinite(plantId) || plantId <= 0) return "Unassigned"
      return getPlantName(plantId)
    }
  }, [getPlantName])

  // ── Filtered data ──────────────────────────────────────────────────────────

  const scopedUsers = useMemo(() => {
    if (!isPlantSupervisor) return users
    if (!currentUserPlantId) return []

    return users.filter(
      (user) => normalizeNumericString(user.plant_id) === currentUserPlantId
    )
  }, [isPlantSupervisor, currentUserPlantId, users])

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return scopedUsers.filter((user) => {
      const matchesSearch =
        !q ||
        `${user.first_name} ${user.last_name}`.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.role_name.toLowerCase().includes(q) ||
        getUserPlantLabel(user).toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === "all" || user.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [scopedUsers, searchQuery, statusFilter, getUserPlantLabel])

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleView(user: User) {
    const userId = getRouteUserId(user)
    if (!userId) {
      toast.error("Unable to open user details because this record has an invalid ID.")
      return
    }
    router.push(`/user-management/${userId}`)
  }

  function handleEdit(user: User) {
    const userId = getRouteUserId(user)
    if (!userId) {
      toast.error("Unable to edit user because this record has an invalid ID.")
      return
    }
    router.push(`/user-management/${userId}/edit`)
  }

  function handleAddNew() {
    router.push("/user-management/add")
  }

  async function handleToggleStatus(user: User) {
    const userId = getRouteUserId(user)
    if (!userId) {
      toast.error("Unable to update status because this record has an invalid ID.")
      return
    }

    updateUserMutation.mutate({
      id: userId,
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

  function handleDelete(user: User) {
    const userId = getRouteUserId(user)
    if (!userId) {
      toast.error("Unable to delete user because this record has an invalid ID.")
      return
    }

    setUserToDelete(user)
  }

  function confirmDelete() {
    if (!userToDelete) return

    const userId = getRouteUserId(userToDelete)
    if (!userId) {
      toast.error("Unable to delete user because this record has an invalid ID.")
      setUserToDelete(null)
      return
    }

    deleteUserMutation.mutate(userId, {
      onSuccess: () => setUserToDelete(null),
    })
  }

  // ── Table columns ──────────────────────────────────────────────────────────

  const columns = useMemo<ColumnDef<User>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-auto px-2"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Full Name
            <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.first_name} {row.original.last_name}</p>
            <p className="text-xs text-muted-foreground">{row.original.email}</p>
          </div>
        ),
      },
      {
        accessorKey: "role_name",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-auto px-2"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Role
            <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => <RoleBadge role={row.original.role_name} />,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <RowActions
            user={row.original}
            onView={handleView}
            onEdit={handleEdit}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDelete}
          />
        ),
        enableSorting: false,
        size: 48,
      },
    ],
    [getUserPlantLabel]
  )

  // ── Table instance ─────────────────────────────────────────────────────────

  const table = useReactTable({
    data: filteredUsers,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredUsers.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  const totalUsers = scopedUsers.length
  const activeUsers = scopedUsers.filter((u) => u.status === "active").length
  const inactiveUsers = scopedUsers.filter((u) => u.status === "inactive").length

  if (isLoading) {
    return <LoadingState title="Loading users" description="Fetching users, roles, and plants..." />
  }

  if (isError) {
    return (
      <ErrorState
        description={getErrorMessage(combinedError, "We couldn't load users.")}
        onRetry={() => {
          void Promise.all([refetchUsers(), refetchRoles(), refetchPlants()])
        }}
      />
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">User Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage user accounts, roles, and plant assignments
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* <Button variant="outline" disabled>
            <DownloadIcon />
            Export Excel
          </Button> */}
          <Button onClick={handleAddNew}>
            <PlusIcon />
            Add User
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Users" value={totalUsers} />
        <SummaryCard label="Active" value={activeUsers} highlight="green" />
        <SummaryCard label="Inactive" value={inactiveUsers} />
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by name, ID, email, role…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border/60 p-1">
          {(["all", "active", "inactive"] as StatusFilter[]).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors capitalize ${
                statusFilter === filter
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="bg-muted/40 hover:bg-muted/40">
                {hg.headers.map((header) => (
                  <TableHead key={header.id} style={{ width: header.getSize() }}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {totalRows === 0
            ? "No results"
            : `Showing ${fromRow}–${toRow} of ${totalRows} user${totalRows !== 1 ? "s" : ""}`}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronsLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeftIcon />
          </Button>
          <span className="px-2 text-foreground font-medium">
            {pageIndex + 1} / {table.getPageCount() || 1}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <ChevronRightIcon />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <ChevronsRightIcon />
          </Button>
        </div>
      </div>

      {/* Delete confirmation modal */}
      <Dialog
        open={!!userToDelete}
        onOpenChange={(open) => {
          if (!open) setUserToDelete(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangleIcon className="size-4 text-amber-500" />
              Delete User
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                &quot;{userToDelete ? `${userToDelete.first_name} ${userToDelete.last_name}` : ""}&quot;
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setUserToDelete(null)}
              disabled={deleteUserMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
