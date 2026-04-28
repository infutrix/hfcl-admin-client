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

import type { Plant } from "@/lib/schema/plant.schema"
import { usePlants } from "@/lib/context/plant.context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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

// ─── Constants ───────────────────────────────────────────────────────────────

const SHIFT_LABELS: Record<string, string> = {
  single: "Single",
  double: "Double",
  triple: "Triple",
}

const PAGE_SIZE = 10

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Plant["status"] }) {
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

interface RowActionsProps {
  plant: Plant
  onView: (plant: Plant) => void
  onEdit: (plant: Plant) => void
  onToggleStatus: (plant: Plant) => void
  onDelete: (plant: Plant) => void
}

function RowActions({
  plant,
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
}: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onView(plant)}>
          <EyeIcon />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(plant)}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onToggleStatus(plant)}>
          {plant.status === "active" ? (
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
          className={
            plant.hasHistoricalRecords
              ? "opacity-50 cursor-not-allowed"
              : "text-destructive focus:text-destructive"
          }
          onClick={() => onDelete(plant)}
          disabled={plant.hasHistoricalRecords}
        >
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type StatusFilter = "all" | "active" | "inactive"

// ─── Main Component ───────────────────────────────────────────────────────────

const PlantManagement = () => {
  const router = useRouter()
  const { plants, toggleStatus, deletePlant } = usePlants()

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  // ── Filtered data ──────────────────────────────────────────────────────────

  const filteredPlants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return plants.filter((plant) => {
      const matchesSearch =
        !q ||
        plant.name.toLowerCase().includes(q) ||
        plant.id.toLowerCase().includes(q) ||
        plant.locationCode.toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === "all" || plant.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [plants, searchQuery, statusFilter])

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleView(plant: Plant) {
    router.push(`/plant-management/${plant.id}`)
  }

  function handleEdit(plant: Plant) {
    router.push(`/plant-management/${plant.id}/edit`)
  }

  function handleAddNew() {
    router.push("/plant-management/add")
  }

  function handleToggleStatus(plant: Plant) {
    toggleStatus(plant.id)
    const nextStatus = plant.status === "active" ? "inactive" : "active"
    toast.success(
      `${plant.name} has been ${nextStatus === "active" ? "activated" : "deactivated"}.`
    )
  }

  function handleDelete(plant: Plant) {
    if (plant.hasHistoricalRecords) {
      toast.error("Deletion blocked", {
        description: `${plant.name} has historical records and cannot be deleted.`,
      })
      return
    }
    toast.warning(`Delete "${plant.name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => {
          deletePlant(plant.id)
          toast.success(`${plant.name} has been deleted.`)
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => {},
      },
    })
  }

  // ── Table columns ──────────────────────────────────────────────────────────

  const columns = useMemo<ColumnDef<Plant>[]>(
    () => [
      {
        accessorKey: "id",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-auto px-2"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Plant ID
            <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {row.original.id}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-auto px-2"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Plant Name
            <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.name}</span>
        ),
      },
      {
        accessorKey: "locationCode",
        header: "Location Code",
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.locationCode}</span>
        ),
      },
      {
        accessorKey: "shiftConfiguration",
        header: "Shift Config",
        cell: ({ row }) => (
          <Badge variant="secondary">
            {SHIFT_LABELS[row.original.shiftConfiguration]}
          </Badge>
        ),
      },
      {
        id: "assignedDevices",
        header: "Devices",
        cell: ({ row }) => {
          const count = row.original.assignedDevices.length
          return (
            <Badge variant="outline" className="text-muted-foreground">
              {count} {count === 1 ? "device" : "devices"}
            </Badge>
          )
        },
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
            plant={row.original}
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // ── Table instance ─────────────────────────────────────────────────────────

  const table = useReactTable({
    data: filteredPlants,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredPlants.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  const totalPlants = plants.length
  const activePlants = plants.filter((p) => p.status === "active").length
  const inactivePlants = plants.filter((p) => p.status === "inactive").length

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Plant Registry</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage plant records, devices, and operational status
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <PlusIcon />
          Add Plant
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Plants" value={totalPlants} />
        <SummaryCard label="Active" value={activePlants} highlight="green" />
        <SummaryCard label="Inactive" value={inactivePlants} />
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by name, ID, or location…"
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
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/30 hover:bg-muted/30">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center text-muted-foreground"
                >
                  No plants found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}–{toRow} of {totalRows}{" "}
            {totalRows === 1 ? "plant" : "plants"}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => table.firstPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="First page"
            >
              <ChevronsLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeftIcon />
            </Button>
            <span className="px-3 py-1 text-sm">
              Page {pageIndex + 1} of {table.getPageCount()}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
            >
              <ChevronRightIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => table.lastPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Last page"
            >
              <ChevronsRightIcon />
            </Button>
          </div>
        </div>
      )}

    </div>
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

export default PlantManagement