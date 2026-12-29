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
  ArrowUpDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ErrorState } from "@/components/ui/error-state"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { LoadingState } from "@/components/ui/loading-state"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useDeleteFiberType, useFiberTypesWithUsage, useSaveFiberType } from "@/lib/hooks/use-fiber-types"
import type { FiberTypeFormData, FiberTypeWithUsage } from "@/lib/routes/fiber-type.route"

const PAGE_SIZE = 10
/** Groups offered in the form; the pickers list them in this order. */
const CATEGORIES = ["Single Mode", "Multi Mode", "Other"]
const ALL = "all"

const EMPTY_FORM: FiberTypeFormData = { name: "", category: "Other" }

function batchesLabel(count: number) {
  return `${count} ${count === 1 ? "batch" : "batches"}`
}

/** Add / edit dialog. `fiberType` null = add. */
function FiberTypeDialog({
  open,
  fiberType,
  onClose,
}: {
  open: boolean
  fiberType: FiberTypeWithUsage | null
  onClose: () => void
}) {
  const [form, setForm] = useState<FiberTypeFormData>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [openedFor, setOpenedFor] = useState<FiberTypeWithUsage | null | undefined>(undefined)
  const save = useSaveFiberType()

  // Reset the form each time the dialog opens (render-time state sync, no effect needed).
  if (open && openedFor !== fiberType) {
    setOpenedFor(fiberType)
    setForm(fiberType ? { name: fiberType.name, category: fiberType.category } : EMPTY_FORM)
    setError(null)
  }
  if (!open && openedFor !== undefined) setOpenedFor(undefined)

  const categories = fiberType && !CATEGORIES.includes(fiberType.category) ? [...CATEGORIES, fiberType.category] : CATEGORIES
  const renamed = !!fiberType && form.name.trim() !== fiberType.name

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setError("Name is required.")
      return
    }
    save.mutate(
      { id: fiberType?.id, data: { name, category: form.category } },
      { onSuccess: onClose, onError: (err) => setError(getErrorMessage(err, "Could not save the fiber type.")) }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !save.isPending && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{fiberType ? "Edit Fiber Type" : "Add Fiber Type"}</DialogTitle>
            <DialogDescription>
              Fiber types are offered on the QA dashboard and the batch form. Testers can also add new ones there; those
              start under &quot;Other&quot;.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="fiber-type-name">Name</FieldLabel>
              <Input
                id="fiber-type-name"
                placeholder="e.g. G.657A1 180"
                value={form.name}
                maxLength={100}
                autoFocus
                aria-invalid={!!error || undefined}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value })
                  setError(null)
                }}
              />
              {renamed && fiberType.batch_count > 0 && (
                <FieldDescription>
                  {batchesLabel(fiberType.batch_count)} keep the old name &quot;{fiberType.name}&quot;.
                </FieldDescription>
              )}
              {error && <FieldError>{error}</FieldError>}
            </Field>

            <Field>
              <FieldLabel htmlFor="fiber-type-category">Category</FieldLabel>
              <Select value={form.category} onValueChange={(category) => setForm({ ...form, category })}>
                <SelectTrigger id="fiber-type-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>The group it is listed under in the fiber type pickers.</FieldDescription>
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Spinner data-icon="inline-start" />}
              {fiberType ? "Save" : "Add Fiber Type"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const FiberTypes = () => {
  const { data: fiberTypes = [], isLoading, isError, error, refetch } = useFiberTypesWithUsage()
  const deleteMutation = useDeleteFiberType()
  const [dialog, setDialog] = useState<{ open: boolean; fiberType: FiberTypeWithUsage | null }>({
    open: false,
    fiberType: null,
  })
  const [toDelete, setToDelete] = useState<FiberTypeWithUsage | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [category, setCategory] = useState(ALL)
  const [sorting, setSorting] = useState<SortingState>([])

  const categories = useMemo(() => [...new Set(fiberTypes.map((t) => t.category))], [fiberTypes])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return fiberTypes.filter(
      (t) => (category === ALL || t.category === category) && (!q || t.name.toLowerCase().includes(q))
    )
  }, [fiberTypes, searchQuery, category])

  const columns: ColumnDef<FiberTypeWithUsage>[] = [
    {
      id: "srno",
      header: () => <span>Sr No</span>,
      cell: ({ row, table }) => {
        const { pageIndex, pageSize } = table.getState().pagination
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {row.index + 1 + pageIndex * pageSize}
          </span>
        )
      },
      enableSorting: false,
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
          Fiber Type
          <ArrowUpDownIcon data-icon="inline-end" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <Badge variant={row.original.category === "Other" ? "outline" : "secondary"}>{row.original.category}</Badge>
      ),
    },
    {
      accessorKey: "batch_count",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-auto px-2"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Used By
          <ArrowUpDownIcon data-icon="inline-end" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground tabular-nums">{batchesLabel(row.original.batch_count)}</span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const fiberType = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${fiberType.name}`}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setDialog({ open: true, fiberType })}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem variant="destructive" onClick={() => setToDelete(fiberType)}>
                  <Trash2Icon />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      enableSorting: false,
    },
  ]

  const table = useReactTable<FiberTypeWithUsage>({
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
    return <LoadingState title="Loading fiber types" description="Fetching fiber types and where they are used..." />
  }

  if (isError) {
    return (
      <ErrorState description={getErrorMessage(error, "We couldn't load fiber types.")} onRetry={() => void refetch()} />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">Fiber Types</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            The fiber types offered on the QA dashboard and the batch form
          </p>
        </div>
        <Button onClick={() => setDialog({ open: true, fiberType: null })}>
          <PlusIcon data-icon="inline-start" />
          Add Fiber Type
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <InputGroup className="max-w-xs min-w-48 flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search fiber types..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              table.firstPage()
            }}
            aria-label="Search fiber types"
          />
        </InputGroup>
        <ToggleGroup
          type="single"
          variant="outline"
          value={category}
          aria-label="Filter by category"
          onValueChange={(value) => {
            if (!value) return
            setCategory(value)
            table.firstPage()
          }}
        >
          <ToggleGroupItem value={ALL}>All</ToggleGroupItem>
          {categories.map((c) => (
            <ToggleGroupItem key={c} value={c}>
              {c}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="bg-muted/30 hover:bg-muted/30">
                {hg.headers.map((h) => (
                  <TableHead key={h.id}>
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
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
                  {fiberTypes.length ? "No fiber type matches the search." : "No fiber types yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}-{toRow} of {totalRows} fiber {totalRows === 1 ? "type" : "types"}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()} aria-label="First page">
              <ChevronsLeftIcon />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
              <ChevronLeftIcon />
            </Button>
            <span className="px-3 py-1 text-sm">
              Page {pageIndex + 1} of {table.getPageCount()}
            </span>
            <Button variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
              <ChevronRightIcon />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => table.lastPage()} disabled={!table.getCanNextPage()} aria-label="Last page">
              <ChevronsRightIcon />
            </Button>
          </div>
        </div>
      )}

      <FiberTypeDialog
        open={dialog.open}
        fiberType={dialog.fiberType}
        onClose={() => setDialog({ open: false, fiberType: null })}
      />

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && !deleteMutation.isPending && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete fiber type &quot;{toDelete?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              It will no longer be offered on the QA dashboard or the batch form.
              {toDelete && toDelete.batch_count > 0
                ? ` The ${batchesLabel(toDelete.batch_count)} already set to it keep it.`
                : " No batch uses it."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault()
                if (toDelete) deleteMutation.mutate(toDelete, { onSuccess: () => setToDelete(null) })
              }}
            >
              {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default FiberTypes
