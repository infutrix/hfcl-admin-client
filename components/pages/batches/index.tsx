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
  ArrowUpDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  PowerOffIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useBatches,
  useDeleteBatch,
  useUpdateBatch,
} from "@/lib/hooks/use-batches"
import type { BatchListItem } from "@/lib/schema/batch.schema"
import { verifierName } from "@/components/pages/reports/verification"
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

function SummaryCard({ label, value, highlight }: { label: string; value: number; highlight?: "green" }) {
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

interface RowActionsProps {
  batch: BatchListItem
  onView: (batch: BatchListItem) => void
  onEdit: (batch: BatchListItem) => void
  onToggleStatus: (batch: BatchListItem) => void
  onDelete: (batch: BatchListItem) => void
}

function RowActions({ batch, onView, onEdit, onToggleStatus, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onView(batch)}>
          <EyeIcon />View details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(batch)}>
          <PencilIcon />Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onToggleStatus(batch)}>
          {batch.status ? (
            <>
              <PowerOffIcon />Deactivate
            </>
          ) : (
            <>
              <PowerIcon />Activate
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(batch)}>
          <Trash2Icon />Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const Batches = () => {
  const router = useRouter()
  const [batchToDelete, setBatchToDelete] = useState<BatchListItem | null>(null)
  const { data: batches = [], isLoading, isError, error, refetch } = useBatches()
  const updateBatchMutation = useUpdateBatch()
  const deleteBatchMutation = useDeleteBatch({
    onSuccess: () => setBatchToDelete(null),
  })
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return batches.filter((batch) => {
      const matchesSearch =
        !q ||
        (batch?.batch ?? "").toLowerCase().includes(q) ||
        (batch?.fiber_type ?? "").toLowerCase().includes(q) ||
        (batch?.sfg_stage?.name ?? "").toLowerCase().includes(q) ||
        (batch?.plant?.plant_name ?? "").toLowerCase().includes(q) ||
        (batch?.customer?.name ?? "").toLowerCase().includes(q) ||
        (batch?.cable_type?.name ?? "").toLowerCase().includes(q) ||
        (batch?.cable_profile?.cable_profile_name ?? "").toLowerCase().includes(q)

      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? batch.status : !batch.status)

      return matchesSearch && matchesStatus
    })
  }, [batches, searchQuery, statusFilter])

  function handleView(batch: BatchListItem) {
    router.push(`/batches/${batch.id}`)
  }

  function handleEdit(batch: BatchListItem) {
    router.push(`/batches/${batch.id}/edit`)
  }

  function handleAddNew() {
    router.push("/batches/add")
  }

  function handleToggleStatus(batch: BatchListItem) {
    updateBatchMutation.mutate({ id: batch.id, data: { status: !batch.status } })
  }

  function confirmDelete() {
    if (!batchToDelete) return
    deleteBatchMutation.mutate(batchToDelete.id)
  }

  const columns: ColumnDef<BatchListItem>[] = [
    {
      id: "srno",
      header: () => <span>Sr No</span>,
      cell: ({ row, table }) => {
        const { pageIndex, pageSize } = table.getState().pagination as {
          pageIndex: number
          pageSize: number
        }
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
      accessorKey: "batch",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-auto px-2"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Batch / Drum No. <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-mono font-medium">{row.original.batch}</span>,
    },
    {
      id: "sfg_stage",
      header: "SFG Stage",
      cell: ({ row }) => <span>{row.original.sfg_stage?.name ?? "-"}</span>,
    },
    {
      id: "cable_type",
      header: "Cable Type",
      cell: ({ row }) => <span>{row.original.cable_type?.name ?? "-"}</span>,
    },
    {
      id: "cable_profile",
      header: "Cable Profile",
      cell: ({ row }) => <span>{row.original.cable_profile?.cable_profile_name ?? "-"}</span>,
    },
    {
      accessorKey: "fiber_type",
      header: "Fiber Type",
      cell: ({ row }) => <span>{row.original.fiber_type}</span>,
    },
    {
      id: "plant",
      header: "Plant",
      cell: ({ row }) => <span>{row.original?.plant?.plant_name ?? "Unknown Plant"}</span>,
    },
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => <span>{row.original?.customer?.name ?? "Unknown Customer"}</span>,
    },
    {
      id: "assigned_to",
      header: "Picked By",
      cell: ({ row }) => (
        <span className={row.original.assigned_to ? undefined : "text-muted-foreground"}>
          {verifierName(row.original.assigned_to) ?? "Not picked up"}
        </span>
      ),
    },
    {
      id: "testing",
      header: "Testing",
      cell: ({ row }) => {
        const tested = row.original.testing?.tested_fibers ?? 0
        return tested > 0 ? (
          <Badge variant="secondary">{tested} fibers tested</Badge>
        ) : (
          <span className="text-muted-foreground">Not started</span>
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
          batch={row.original}
          onView={handleView}
          onEdit={handleEdit}
          onToggleStatus={handleToggleStatus}
          onDelete={setBatchToDelete}
        />
      ),
      enableSorting: false,
      size: 48,
    },
  ]

  const table = useReactTable<BatchListItem>({
    data: filteredBatches,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredBatches.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  if (isLoading) {
    return <LoadingState title="Loading batches" description="Fetching batch registry data..." />
  }

  if (isError) {
    return (
      <ErrorState
        description={getErrorMessage(error, "We couldn't load batches.")}
        onRetry={() => {
          void refetch()
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Batches</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Create batches with their testing configuration. Newest first. Testers pick from active batches.
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <PlusIcon />Add Batch
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Batches" value={batches.length} />
        <SummaryCard
          label="Active"
          value={batches.filter((batch) => batch.status === true).length}
          highlight="green"
        />
        <SummaryCard label="Inactive" value={batches.filter((batch) => batch.status === false).length} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs min-w-48 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search batch no., profile, customer..."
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
              className={`rounded-full px-3 py-1 text-sm font-medium capitalize transition-colors ${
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

      <div className="overflow-hidden rounded-xl border border-border/60">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/30 hover:bg-muted/30">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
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
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  No batches found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}-{toRow} of {totalRows} {totalRows === 1 ? "batch" : "batches"}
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

      <Dialog
        open={!!batchToDelete}
        onOpenChange={(open) => {
          if (!open) setBatchToDelete(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Batch</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete
              <span className="font-medium text-foreground"> &quot;{batchToDelete?.batch}&quot;</span>? It will no longer be
              offered to testers. Test sessions already run on it are kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchToDelete(null)} disabled={deleteBatchMutation.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteBatchMutation.isPending}>
              {deleteBatchMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default Batches