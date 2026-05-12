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
import {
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
} from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCableProfiles,
  useDeleteCableProfile,
  useUpdateCableProfile,
} from "@/lib/hooks/use-cable-profiles"
import type { CableProfileListItem } from "@/lib/schema/cable-profile.schema"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const PAGE_SIZE = 10
type StatusFilter = "all" | "active" | "inactive"

function StatusBadge({ status }: { status: boolean }) {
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
    <div className="rounded-2xl border border-border/60 bg-card px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${highlight === "green" ? "text-green-600 dark:text-green-400" : ""}`}>
        {value}
      </p>
    </div>
  )
}

interface RowActionsProps {
  profile: CableProfileListItem
  onView: (profile: CableProfileListItem) => void
  onEdit: (profile: CableProfileListItem) => void
  onToggleStatus: (profile: CableProfileListItem) => void
  onDelete: (profile: CableProfileListItem) => void
}

function RowActions({ profile, onView, onEdit, onToggleStatus, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onView(profile)}>
          <EyeIcon />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(profile)}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onToggleStatus(profile)}>
          {profile.status ? (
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
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(profile)}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function CableProfileManagement() {
  const router = useRouter()
  const [profileToDelete, setProfileToDelete] = useState<CableProfileListItem | null>(null)
  const { data: profiles = [], isLoading, isError, error } = useCableProfiles()
  const updateMutation = useUpdateCableProfile()
  const deleteMutation = useDeleteCableProfile({
    onSuccess: () => setProfileToDelete(null),
  })

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return profiles.filter((profile) => {
      const attributes = profile.attributes ?? []
      const matchesSearch =
        !q ||
        profile.cable_profile_name.toLowerCase().includes(q) ||
        (profile.profile_key_value ?? "").toLowerCase().includes(q) ||
        attributes.some(
          (attribute) =>
            attribute.attribute_name.toLowerCase().includes(q) ||
            (attribute.attribute_colors ?? "").toLowerCase().includes(q)
        )
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? profile.status : !profile.status)
      return matchesSearch && matchesStatus
    })
  }, [profiles, searchQuery, statusFilter])

  function handleView(profile: CableProfileListItem) {
    router.push(`/cable-profile-management/${profile.id}`)
  }

  function handleEdit(profile: CableProfileListItem) {
    router.push(`/cable-profile-management/${profile.id}/edit`)
  }

  function handleAddNew() {
    router.push("/cable-profile-management/add")
  }

  function handleToggleStatus(profile: CableProfileListItem) {
    updateMutation.mutate({
      id: profile.id,
      data: { status: !profile.status },
    })
  }

  function confirmDelete() {
    if (!profileToDelete) return
    deleteMutation.mutate(profileToDelete.id)
  }

  const columns: ColumnDef<CableProfileListItem>[] = [
    {
      id: "srno",
      header: () => <span>Sr No</span>,
      cell: ({ row, table }) => {
        const { pageIndex, pageSize } = table.getState().pagination as { pageIndex: number; pageSize: number }
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {row.index + 1 + pageIndex * pageSize}
          </span>
        )
      },
      enableSorting: false,
      size: 48,
    },
    {
      accessorKey: "cable_profile_name",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="-ml-2 h-auto px-2" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Profile Name
          <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.original.cable_profile_name}</span>,
    },
    {
      id: "attributes",
      header: "Attributes",
      cell: ({ row }) => <span>{row.original.attributes?.length ?? 0}</span>,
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
          profile={row.original}
          onView={handleView}
          onEdit={handleEdit}
          onToggleStatus={handleToggleStatus}
          onDelete={setProfileToDelete}
        />
      ),
      enableSorting: false,
      size: 48,
    },
  ]

  const table = useReactTable<CableProfileListItem>({
    data: filteredProfiles,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredProfiles.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Cable Profile Registry</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage cable profiles, attributes, and status</p>
        </div>
        <Button onClick={handleAddNew}>
          <PlusIcon />
          Add Profile
        </Button>
      </div>

      {isError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {getErrorMessage(error, "Failed to load cable profiles.")}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Profiles" value={profiles.length} />
        <SummaryCard label="Active" value={profiles.filter((profile) => profile.status).length} highlight="green" />
        <SummaryCard label="Inactive" value={profiles.filter((profile) => !profile.status).length} />
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by profile or attributes..."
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
                statusFilter === filter ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/30 hover:bg-muted/30">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  Loading profiles...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  No cable profiles found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}–{toRow} of {totalRows} {totalRows === 1 ? "profile" : "profiles"}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()} aria-label="First page">
              <ChevronsLeftIcon />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
              <ChevronLeftIcon />
            </Button>
            <span className="px-3 py-1 text-sm">Page {pageIndex + 1} of {table.getPageCount()}</span>
            <Button variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
              <ChevronRightIcon />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.lastPage()} disabled={!table.getCanNextPage()} aria-label="Last page">
              <ChevronsRightIcon />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!profileToDelete} onOpenChange={(open) => { if (!open) setProfileToDelete(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Cable Profile</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-medium text-foreground">&quot;{profileToDelete?.cable_profile_name}&quot;</span>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProfileToDelete(null)} disabled={deleteMutation.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
