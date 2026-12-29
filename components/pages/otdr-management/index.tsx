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
  MoreHorizontalIcon, PlusIcon, SearchIcon,
  ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon,
  ArrowUpDownIcon, EyeIcon, PencilIcon, PowerIcon, PowerOffIcon, Trash2Icon,
} from "lucide-react"

import type { OtdrDevice } from "@/lib/schema/otdr.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useDeleteOtdrDevice,
  useOtdrDevices,
  useUpdateOtdrDevice,
} from "@/lib/hooks/use-otdr"
import { CalibrationBadge, fmtDueDate } from "@/components/calibration-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { LoadingState } from "@/components/ui/loading-state"
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow,
} from "@/components/ui/table"

const PAGE_SIZE = 10
type StatusFilter = "all" | "active" | "inactive"

function StatusBadge({ status }: { status: OtdrDevice["status"] }) {
  return (
    <Badge variant="outline" className={
      status
        ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
        : "border-border bg-muted/30 text-muted-foreground"
    }>
      {status ? "Active" : "Inactive"}
    </Badge>
  )
}

function SummaryCard({ label, value, highlight }: { label: string; value: number; highlight?: "green" }) {
  return (
    <div className="rounded-xl bg-card shadow-card ring-1 ring-border px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${highlight === "green" ? "text-green-600 dark:text-green-400" : ""}`}>
        {value}
      </p>
    </div>
  )
}

interface RowActionsProps {
  device: OtdrDevice
  onView: (d: OtdrDevice) => void
  onEdit: (d: OtdrDevice) => void
  onToggleStatus: (d: OtdrDevice) => void
  onDelete: (d: OtdrDevice) => void
}
function RowActions({ device, onView, onEdit, onToggleStatus, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions"><MoreHorizontalIcon /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onView(device)}><EyeIcon />View details</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(device)}><PencilIcon />Edit</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onToggleStatus(device)}>
          {device.status ? <><PowerOffIcon />Deactivate</> : <><PowerIcon />Activate</>}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(device)}>
          <Trash2Icon />Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const OTDRManagement = () => {
  const router = useRouter()
  const [deviceToDelete, setDeviceToDelete] = useState<OtdrDevice | null>(null)
  const { data: devices = [], isLoading, isError, error, refetch } = useOtdrDevices()
  const updateOtdrMutation = useUpdateOtdrDevice()
  const deleteOtdrMutation = useDeleteOtdrDevice({
    onSuccess: () => setDeviceToDelete(null),
  })
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredDevices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return devices.filter((d) => {
      const matchesSearch = !q ||
        (d?.device_name ?? "").toLowerCase().includes(q) ||
        (d?.device_id ?? "").toLowerCase().includes(q) ||
        (d?.manufacturer ?? "").toLowerCase().includes(q) ||
        (d?.model ?? "").toLowerCase().includes(q) ||
        (d?.ip_address ?? "").includes(q) ||
        String(d.plant_id).includes(q)
      return matchesSearch && (statusFilter === "all" || (statusFilter === "active" ? d.status : !d.status))
    })
  }, [devices, searchQuery, statusFilter])

  function handleView(d: OtdrDevice) { router.push(`/otdr-management/${d.id}`) }
  function handleEdit(d: OtdrDevice) { router.push(`/otdr-management/${d.id}/edit`) }
  function handleAddNew() { router.push("/otdr-management/add") }

  async function handleToggleStatus(device: OtdrDevice) {
    updateOtdrMutation.mutate({
      id: device.id,
      data: {
        device_name: device.device_name,
        device_id: device.device_id,
        ip_address: device.ip_address,
        port: device.port,
        manufacturer: device.manufacturer,
        model: device.model,
        serial_number: device.serial_number,
        plant_id: device.plant_id,
        calibration_due_date: device.calibration_due_date ?? null,
        status: !device.status,
      },
    })
  }

  function confirmDelete() {
    if (!deviceToDelete) return
    deleteOtdrMutation.mutate(deviceToDelete.id)
  }

  const columns: ColumnDef<OtdrDevice>[] = [
    {
      id: "srno",
      header: () => <span>Sr No</span>,
      cell: ({ row, table }) => {
        const { pageIndex, pageSize } = table.getState().pagination as { pageIndex: number; pageSize: number }
        return <span className="font-mono text-xs font-medium text-muted-foreground">{row.index + 1 + pageIndex * pageSize}</span>
      },
      enableSorting: false,
      size: 48,
    },
    {
      accessorKey: "device_name",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="-ml-2 h-auto px-2" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Device Name <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.original.device_name}</span>,
    },
    {
      accessorKey: "device_id",
      header: "Device ID",
      cell: ({ row }) => <span className="font-mono text-xs font-medium text-muted-foreground">{row.original.device_id}</span>,
    },
    {
      accessorKey: "ip_address",
      header: "IP Address",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.ip_address}</span>,
    },
    {
      accessorKey: "port",
      header: "Port",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.port}</span>,
    },
    {
      accessorKey: "manufacturer",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="-ml-2 h-auto px-2" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Manufacturer <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span>{row.original.manufacturer}</span>,
    },
    {
      accessorKey: "model",
      header: "Model",
      cell: ({ row }) => <Badge variant="secondary">{row.original.model}</Badge>,
    },
    {
      accessorKey: "plant_id",
      header: "Plant ID",
      cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.original.plant_id}</span>,
    },
    {
      accessorFn: (d) => d.calibration_due_date ?? "9999-12-31",
      id: "calibration_due_date",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="-ml-2 h-auto px-2" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Calibration Due <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span className="text-xs tabular-nums">{fmtDueDate(row.original.calibration_due_date)}</span>
          <CalibrationBadge dueDate={row.original.calibration_due_date} />
        </div>
      ),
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
          device={row.original}
          onView={handleView}
          onEdit={handleEdit}
          onToggleStatus={handleToggleStatus}
          onDelete={setDeviceToDelete}
        />
      ),
      enableSorting: false,
      size: 48,
    },
  ]

  const table = useReactTable<OtdrDevice>({
    data: filteredDevices,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredDevices.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  if (isLoading) {
    return <LoadingState title="Loading OTDR devices" description="Fetching OTDR registry data..." />
  }

  if (isError) {
    return (
      <ErrorState
        description={getErrorMessage(error, "We couldn't load OTDR devices.")}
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
          <h1 className="text-[1.625rem] leading-tight font-semibold">OTDR Device Registry</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage OTDR devices, connectivity settings, and operational status</p>
        </div>
        <Button onClick={handleAddNew}><PlusIcon />Add Device</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Devices" value={devices.length} />
        <SummaryCard label="Active" value={devices.filter((d) => d.status === true).length} highlight="green" />
        <SummaryCard label="Inactive" value={devices.filter((d) => d.status === false).length} />
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search by name, ID, IP, manufacturer…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border/60 p-1">
          {(["all", "active", "inactive"] as StatusFilter[]).map((filter) => (
            <button key={filter} onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors capitalize ${statusFilter === filter ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {filter}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="bg-muted/30 hover:bg-muted/30">
                {hg.headers.map((h) => (
                  <TableHead key={h.id}>{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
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
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">No devices found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Showing {fromRow}–{toRow} of {totalRows} {totalRows === 1 ? "device" : "devices"}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()} aria-label="First page"><ChevronsLeftIcon /></Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page"><ChevronLeftIcon /></Button>
            <span className="px-3 py-1 text-sm">Page {pageIndex + 1} of {table.getPageCount()}</span>
            <Button variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page"><ChevronRightIcon /></Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.lastPage()} disabled={!table.getCanNextPage()} aria-label="Last page"><ChevronsRightIcon /></Button>
          </div>
        </div>
      )}

      <Dialog open={!!deviceToDelete} onOpenChange={(open) => { if (!open) setDeviceToDelete(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Device</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-medium text-foreground">&quot;{deviceToDelete?.device_name}&quot;</span>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeviceToDelete(null)} disabled={deleteOtdrMutation.isPending}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteOtdrMutation.isPending}>{deleteOtdrMutation.isPending ? "Deleting…" : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OTDRManagement
