"use client"

import { useMemo, useState } from "react"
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
  ArrowUpDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon,
  MoreHorizontalIcon, PencilIcon, PlusIcon, PowerIcon, PowerOffIcon, SearchIcon, Trash2Icon,
} from "lucide-react"

import { CalibrationBadge, calibrationState, CALIBRATION_WARNING_DAYS, fmtDueDate } from "@/components/calibration-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ErrorState } from "@/components/ui/error-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingState } from "@/components/ui/loading-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useDeleteVernier, useSaveVernier, useVerniers } from "@/lib/hooks/use-verniers"
import { vernierFormSchema, type Vernier, type VernierFormData } from "@/lib/schema/vernier.schema"

const PAGE_SIZE = 10
type CalibrationFilter = "all" | "overdue" | "due_soon"
const FILTERS: { value: CalibrationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "due_soon", label: `Due in ${CALIBRATION_WARNING_DAYS} days` },
]

function StatusBadge({ status }: { status: boolean }) {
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

function SummaryCard({ label, value, tone }: { label: string; value: number; tone?: "red" | "amber" }) {
  return (
    <div className="rounded-xl bg-card shadow-card ring-1 ring-border px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${
        tone === "red" && value > 0 ? "text-red-600 dark:text-red-400" : tone === "amber" && value > 0 ? "text-amber-600 dark:text-amber-400" : ""
      }`}>
        {value}
      </p>
    </div>
  )
}

const EMPTY_FORM: VernierFormData = { vernier_no: "", calibration_due_date: null, status: true }

/** Add / edit dialog. `vernier` null = add. */
function VernierDialog({ open, vernier, onClose }: { open: boolean; vernier: Vernier | null; onClose: () => void }) {
  const [form, setForm] = useState<VernierFormData>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [openedFor, setOpenedFor] = useState<Vernier | null | undefined>(undefined)
  const save = useSaveVernier()

  // Reset the form each time the dialog opens (render-time state sync, no effect needed).
  if (open && openedFor !== vernier) {
    setOpenedFor(vernier)
    setForm(vernier ? { vernier_no: vernier.vernier_no, calibration_due_date: vernier.calibration_due_date, status: vernier.status } : EMPTY_FORM)
    setError(null)
  }
  if (!open && openedFor !== undefined) setOpenedFor(undefined)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = vernierFormSchema.safeParse(form)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.")
      return
    }
    save.mutate({ id: vernier?.id, data: parsed.data }, { onSuccess: onClose })
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !save.isPending && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{vernier ? "Edit Vernier Caliper" : "Add Vernier Caliper"}</DialogTitle>
            <DialogDescription>
              The calibration due date is tracked here in the admin panel; it is not printed on test reports.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vernier-no">Vernier Serial No. <span className="text-destructive">*</span></Label>
            <Input
              id="vernier-no"
              placeholder="e.g. B22043653"
              value={form.vernier_no}
              maxLength={100}
              onChange={(e) => (setForm({ ...form, vernier_no: e.target.value }), setError(null))}
              aria-invalid={!!error}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vernier-due">Calibration Due Date</Label>
            <Input
              id="vernier-due"
              type="date"
              value={form.calibration_due_date ?? ""}
              onChange={(e) => setForm({ ...form, calibration_due_date: e.target.value || null })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={form.status} onCheckedChange={(checked) => setForm({ ...form, status: checked === true })} />
            Active (available to testers)
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : vernier ? "Save" : "Add Vernier"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const VernierManagement = () => {
  const { data: verniers = [], isLoading, isError, error, refetch } = useVerniers()
  const save = useSaveVernier()
  const [dialog, setDialog] = useState<{ open: boolean; vernier: Vernier | null }>({ open: false, vernier: null })
  const [toDelete, setToDelete] = useState<Vernier | null>(null)
  const deleteMutation = useDeleteVernier()
  const [searchQuery, setSearchQuery] = useState("")
  const [filter, setFilter] = useState<CalibrationFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return verniers.filter((v) => {
      if (q && !v.vernier_no.toLowerCase().includes(q)) return false
      return filter === "all" || calibrationState(v.calibration_due_date) === filter
    })
  }, [verniers, searchQuery, filter])

  const overdue = verniers.filter((v) => calibrationState(v.calibration_due_date) === "overdue").length
  const dueSoon = verniers.filter((v) => calibrationState(v.calibration_due_date) === "due_soon").length

  const columns: ColumnDef<Vernier>[] = [
    {
      id: "srno",
      header: () => <span>Sr No</span>,
      cell: ({ row, table }) => {
        const { pageIndex, pageSize } = table.getState().pagination
        return <span className="font-mono text-xs font-medium text-muted-foreground">{row.index + 1 + pageIndex * pageSize}</span>
      },
      enableSorting: false,
      size: 48,
    },
    {
      accessorKey: "vernier_no",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="-ml-2 h-auto px-2" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Vernier Serial No. <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.vernier_no}</span>,
    },
    {
      accessorFn: (v) => v.calibration_due_date ?? "9999-12-31",
      id: "calibration_due_date",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="-ml-2 h-auto px-2" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Calibration Due Date <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="tabular-nums">{fmtDueDate(row.original.calibration_due_date)}</span>,
    },
    {
      id: "calibration",
      header: "Calibration",
      cell: ({ row }) => <CalibrationBadge dueDate={row.original.calibration_due_date} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const v = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Open actions"><MoreHorizontalIcon /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setDialog({ open: true, vernier: v })}><PencilIcon />Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={() => save.mutate({ id: v.id, data: { status: !v.status } })}>
                {v.status ? <><PowerOffIcon />Deactivate</> : <><PowerIcon />Activate</>}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setToDelete(v)}>
                <Trash2Icon />Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      enableSorting: false,
      size: 48,
    },
  ]

  const table = useReactTable<Vernier>({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filtered.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  if (isLoading) {
    return <LoadingState title="Loading vernier calipers" description="Fetching vernier calipers and calibration dates..." />
  }

  if (isError) {
    return <ErrorState description={getErrorMessage(error, "We couldn't load vernier calipers.")} onRetry={() => void refetch()} />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">Vernier Calipers</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage vernier calipers used for physical parameters and track their calibration due dates</p>
        </div>
        <Button onClick={() => setDialog({ open: true, vernier: null })}><PlusIcon />Add Vernier</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Verniers" value={verniers.length} />
        <SummaryCard label="Calibration Overdue" value={overdue} tone="red" />
        <SummaryCard label={`Due in ${CALIBRATION_WARNING_DAYS} days`} value={dueSoon} tone="amber" />
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search by serial no…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border/60 p-1">
          {FILTERS.map((f) => (
            <button key={f.value} onClick={() => setFilter(f.value)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${filter === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {f.label}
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
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">No vernier calipers found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Showing {fromRow}–{toRow} of {totalRows} {totalRows === 1 ? "vernier" : "verniers"}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()} aria-label="First page"><ChevronsLeftIcon /></Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page"><ChevronLeftIcon /></Button>
            <span className="px-3 py-1 text-sm">Page {pageIndex + 1} of {table.getPageCount()}</span>
            <Button variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page"><ChevronRightIcon /></Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.lastPage()} disabled={!table.getCanNextPage()} aria-label="Last page"><ChevronsRightIcon /></Button>
          </div>
        </div>
      )}

      <VernierDialog open={dialog.open} vernier={dialog.vernier} onClose={() => setDialog({ open: false, vernier: null })} />

      <Dialog open={!!toDelete} onOpenChange={(open) => { if (!open) setToDelete(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Vernier</DialogTitle>
            <DialogDescription>
              Delete <span className="font-medium text-foreground">&quot;{toDelete?.vernier_no}&quot;</span>? It will no longer be offered to testers. Reports
              already recorded with this vernier keep showing its serial number.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)} disabled={deleteMutation.isPending}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => toDelete && deleteMutation.mutate(toDelete, { onSuccess: () => setToDelete(null) })}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default VernierManagement
