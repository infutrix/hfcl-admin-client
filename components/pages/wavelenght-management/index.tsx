"use client"

import { useEffect, useMemo, useState } from "react"
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table"
import { z } from "zod"
import {
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  ArrowUpDownIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"

import {
  useCreateWavelengthWithConfigs,
  useDeleteWavelength,
  useUpdateWavelengthWithConfigs,
  useWavelengthConfigs,
} from "@/lib/hooks/use-wavelengths"
import type { WavelengthConfigWithWavelength } from "@/lib/schema/wavelenght.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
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
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const PAGE_SIZE = 10

const wavelengthFormSchema = z.object({
  wavelength: z.coerce.number().min(1, "Wavelength is required"),
  gri: z.coerce.number().min(0.0001, "GRI is required"),
  minAttenuation: z.coerce.number().min(0.0001, "Min attenuation is required"),
  maxAttenuation: z.coerce.number().min(0.0001, "Max attenuation is required"),
  unit: z.string().min(1, "Unit is required"),
}).refine((data) => data.minAttenuation <= data.maxAttenuation, {
  message: "Min attenuation should be less than or equal to max attenuation",
  path: ["minAttenuation"],
})

type WavelengthFormData = z.infer<typeof wavelengthFormSchema>

type WavelengthConfigRow = {
  id: number
  cable_wavelength_id: number | null
  wavelength: number | null
  wavelength_unit: string | null
  gri: string
  min_attenuation: string
  max_attenuation: string
  unit: string
  created_at: string
  updated_at: string
}

type ModalState =
  | { type: "add" }
  | { type: "edit"; row: WavelengthConfigRow }
  | null

const EMPTY_FORM: WavelengthFormData = {
  wavelength: 0,
  gri: 0,
  minAttenuation: 0,
  maxAttenuation: 0,
  unit: "dB/km",
}

function toDisplayNumber(value: string | number): string {
  if (typeof value === "number") return value.toString()
  return value
}

function normalizeRow(config: WavelengthConfigWithWavelength): WavelengthConfigRow {
  const cableWavelength = config.cable_wavelength

  return {
    id: config.id,
    cable_wavelength_id: cableWavelength?.id ?? config.cable_wavelength_id ?? null,
    wavelength: cableWavelength?.value ?? null,
    wavelength_unit: cableWavelength?.unit ?? null,
    gri: toDisplayNumber(config.gri),
    min_attenuation: toDisplayNumber(config.min_attenuation),
    max_attenuation: toDisplayNumber(config.max_attenuation),
    unit: config.unit,
    created_at: config.created_at,
    updated_at: config.updated_at,
  }
}

interface WavelengthFormModalProps {
  open: boolean
  mode: "add" | "edit"
  row?: WavelengthConfigRow
  onClose: () => void
}

function WavelengthFormModal({ open, mode, row, onClose }: WavelengthFormModalProps) {
  const isEditing = mode === "edit"
  const [formData, setFormData] = useState<WavelengthFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof WavelengthFormData, string>>>({})

  const createMutation = useCreateWavelengthWithConfigs({ onSuccess: onClose })
  const updateMutation = useUpdateWavelengthWithConfigs({ onSuccess: onClose })

  const isPending = createMutation.isPending || updateMutation.isPending

  useEffect(() => {
    if (!open) return

    if (isEditing && row) {
      setFormData({
        wavelength: Number(row.wavelength),
        gri: Number(row.gri),
        minAttenuation: Number(row.min_attenuation),
        maxAttenuation: Number(row.max_attenuation),
        unit: row.unit,
      })
    } else {
      setFormData(EMPTY_FORM)
    }
    setErrors({})
  }, [open, isEditing, row])

  function handleFieldChange<K extends keyof WavelengthFormData>(field: K, value: string) {
    const nextValue = field === "unit" ? value : Number(value)
    setFormData((prev) => ({ ...prev, [field]: nextValue as WavelengthFormData[K] }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = wavelengthFormSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof WavelengthFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof WavelengthFormData
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    const payload = {
      wavelength: result.data.wavelength,
      wavelength_unit: "nm",
      configs: [
        {
          id: isEditing && row ? row.id : 1,
          gri: result.data.gri,
          minAttenuation: result.data.minAttenuation,
          maxAttenuation: result.data.maxAttenuation,
          unit: result.data.unit,
        },
      ],
    }

    if (isEditing && row && row.cable_wavelength_id !== null) {
      updateMutation.mutate({ id: row.cable_wavelength_id, data: payload })
      return
    }

    createMutation.mutate(payload)
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen && !isPending) onClose() }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Wavelength Config" : "Add Wavelength Config"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update wavelength and attenuation configuration." : "Add a new wavelength with its configuration."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="wavelength">Wavelength (nm) <span className="text-destructive">*</span></Label>
              <Input
                id="wavelength"
                type="number"
                placeholder="e.g. 1310"
                value={formData.wavelength || ""}
                onChange={(e) => handleFieldChange("wavelength", e.target.value)}
                aria-invalid={!!errors.wavelength}
                disabled={isPending}
              />
              {errors.wavelength && <p className="text-xs text-destructive">{errors.wavelength}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gri">GRI <span className="text-destructive">*</span></Label>
              <Input
                id="gri"
                type="number"
                step="0.0001"
                placeholder="e.g. 1.466"
                value={formData.gri || ""}
                onChange={(e) => handleFieldChange("gri", e.target.value)}
                aria-invalid={!!errors.gri}
                disabled={isPending}
              />
              {errors.gri && <p className="text-xs text-destructive">{errors.gri}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="minAttenuation">Min Attenuation (dB/km) <span className="text-destructive">*</span></Label>
              <Input
                id="minAttenuation"
                type="number"
                step="0.001"
                placeholder="e.g. 0.3"
                value={formData.minAttenuation || ""}
                onChange={(e) => handleFieldChange("minAttenuation", e.target.value)}
                aria-invalid={!!errors.minAttenuation}
                disabled={isPending}
              />
              {errors.minAttenuation && <p className="text-xs text-destructive">{errors.minAttenuation}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="maxAttenuation">Max Attenuation (dB/km) <span className="text-destructive">*</span></Label>
              <Input
                id="maxAttenuation"
                type="number"
                step="0.001"
                placeholder="e.g. 0.4"
                value={formData.maxAttenuation || ""}
                onChange={(e) => handleFieldChange("maxAttenuation", e.target.value)}
                aria-invalid={!!errors.maxAttenuation}
                disabled={isPending}
              />
              {errors.maxAttenuation && <p className="text-xs text-destructive">{errors.maxAttenuation}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit">Unit</Label>
            <Input
              id="unit"
              placeholder="dB/km"
              value={formData.unit}
              aria-invalid={!!errors.unit}
              readOnly
              disabled={isPending}
            />
            {errors.unit && <p className="text-xs text-destructive">{errors.unit}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEditing ? "Save Changes" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface RowActionsProps {
  row: WavelengthConfigRow
  onEdit: (row: WavelengthConfigRow) => void
  onDelete: (row: WavelengthConfigRow) => void
  disabled?: boolean
}

function RowActions({ row, onEdit, onDelete, disabled = false }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions" disabled={disabled}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(row)} disabled={disabled}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(row)} disabled={disabled}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const WavelengthManagement = () => {
  const { data: configs = [], isLoading, isError, error } = useWavelengthConfigs()
  const deleteMutation = useDeleteWavelength()

  const [modal, setModal] = useState<ModalState>(null)
  const [rowToDelete, setRowToDelete] = useState<WavelengthConfigRow | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sorting, setSorting] = useState<SortingState>([])

  const rows = useMemo(() => configs.map(normalizeRow), [configs])

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rows.filter((row) =>
      !q ||
      (row.wavelength !== null && String(row.wavelength).includes(q)) ||
      row.gri.toLowerCase().includes(q) ||
      row.min_attenuation.toLowerCase().includes(q) ||
      row.max_attenuation.toLowerCase().includes(q) ||
      row.unit.toLowerCase().includes(q)
    )
  }, [rows, searchQuery])

  function confirmDelete() {
    if (!rowToDelete || rowToDelete.cable_wavelength_id === null) return
    deleteMutation.mutate(rowToDelete.cable_wavelength_id, {
      onSuccess: () => setRowToDelete(null),
    })
  }

  const columns: ColumnDef<WavelengthConfigRow>[] = [
    {
      accessorKey: "wavelength",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-auto px-2"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Wavelength (nm)
          <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="font-medium">{row.original.wavelength ?? "-"}</span>
      ),
    },
    {
      accessorKey: "gri",
      header: "GRI",
      cell: ({ row }) => <span>{row.original.gri}</span>,
    },
    {
      accessorKey: "min_attenuation",
      header: "Min Attenuation (dB/km)",
      cell: ({ row }) => <span>{row.original.min_attenuation}</span>,
    },
    {
      accessorKey: "max_attenuation",
      header: "Max Attenuation (dB/km)",
      cell: ({ row }) => <span>{row.original.max_attenuation}</span>,
    },
    {
      accessorKey: "unit",
      header: "Unit",
      cell: ({ row }) => <span>{row.original.unit}</span>,
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <RowActions
          row={row.original}
          onEdit={(nextRow) => setModal({ type: "edit", row: nextRow })}
          onDelete={setRowToDelete}
          disabled={row.original.cable_wavelength_id === null}
        />
      ),
      enableSorting: false,
      size: 68,
    },
  ]

  const table = useReactTable<WavelengthConfigRow>({
    data: filteredRows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredRows.length
  const fromRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Wavelength Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage wavelength, GRI, and attenuation configuration values
          </p>
        </div>
        <Button onClick={() => setModal({ type: "add" })}>
          <PlusIcon />
          Add Wavelength
        </Button>
      </div>

      {isError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {getErrorMessage(error, "Failed to load wavelength configurations.")}
        </div>
      )}

      <div className="relative w-full max-w-sm">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search wavelength, GRI, attenuation..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="rounded-2xl border border-border/60 overflow-hidden">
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
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  Loading wavelength configurations...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  No wavelength configurations found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}-{toRow} of {totalRows} {totalRows === 1 ? "record" : "records"}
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

      <WavelengthFormModal
        open={modal?.type === "add" || modal?.type === "edit"}
        mode={modal?.type === "edit" ? "edit" : "add"}
        row={modal?.type === "edit" ? modal.row : undefined}
        onClose={() => setModal(null)}
      />

      <Dialog open={!!rowToDelete} onOpenChange={(isOpen) => { if (!isOpen) setRowToDelete(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Wavelength</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete wavelength {rowToDelete?.wavelength ?? "-"} {rowToDelete?.wavelength_unit ?? ""}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRowToDelete(null)} disabled={deleteMutation.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default WavelengthManagement