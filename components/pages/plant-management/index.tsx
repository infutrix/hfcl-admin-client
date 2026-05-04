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
  Trash2Icon,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

import type { Plant, PlantFormData } from "@/lib/schema/plant.schema"
import { plantFormSchema } from "@/lib/schema/plant.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCreatePlant,
  useDeletePlant,
  usePlants,
  useUpdatePlant,
} from "@/lib/hooks/use-plants"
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
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── Types ────────────────────────────────────────────────────────────────────

type ModalState =
  | { type: "add" }
  | { type: "edit"; plant: Plant }
  | { type: "view"; plant: Plant }
  | null

// ─── Constants ───────────────────────────────────────────────────────────────

const PAGE_SIZE = 10
const EMPTY_FORM: PlantFormData = { plant_name: "", location: "" }

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface RowActionsProps {
  plant: Plant
  onView: (plant: Plant) => void
  onEdit: (plant: Plant) => void
  onDelete: (plant: Plant) => void
}

function RowActions({ plant, onView, onEdit, onDelete }: RowActionsProps) {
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
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDelete(plant)}
        >
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ─── View Modal ───────────────────────────────────────────────────────────────

interface PlantViewModalProps {
  open: boolean
  plant: Plant | null
  onClose: () => void
  onEdit: (plant: Plant) => void
  onDelete: (plant: Plant) => void
}

function PlantViewModal({
  open,
  plant,
  onClose,
  onEdit,
  onDelete,
}: PlantViewModalProps) {
  if (!plant) return null

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{plant.plant_name}</DialogTitle>
          <DialogDescription className="font-mono">
            ID: {plant.id} · {plant.location}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Plant ID" value={String(plant.id)} mono />
            <DetailItem label="Location" value={plant.location} />
            <DetailItem label="Created" value={formatDate(plant.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(plant.modified_at)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="destructive"
            onClick={() => { onClose(); onDelete(plant) }}
          >
            <Trash2Icon />
            Delete
          </Button>
          <Button onClick={() => { onClose(); onEdit(plant) }}>
            <PencilIcon />
            Edit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>
        {value}
      </span>
    </div>
  )
}

// ─── Form Modal ───────────────────────────────────────────────────────────────

interface PlantFormModalProps {
  open: boolean
  mode: "add" | "edit"
  plant?: Plant
  onClose: () => void
}

function PlantFormModal({ open, mode, plant, onClose }: PlantFormModalProps) {
  const isEditing = mode === "edit"
  const [formData, setFormData] = useState<PlantFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof PlantFormData, string>>>({})

  useEffect(() => {
    if (open) {
      setFormData(
        isEditing && plant
          ? { plant_name: plant.plant_name, location: plant.location }
          : EMPTY_FORM
      )
      setErrors({})
    }
  }, [open, plant, isEditing])

  const createPlantMutation = useCreatePlant({ onSuccess: onClose })
  const updatePlantMutation = useUpdatePlant({ onSuccess: onClose })

  const isPending = createPlantMutation.isPending || updatePlantMutation.isPending

  function handleFieldChange(field: keyof PlantFormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = plantFormSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof PlantFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof PlantFormData
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    if (isEditing && plant) {
      updatePlantMutation.mutate({ id: plant.id, data: result.data })
    } else {
      createPlantMutation.mutate(result.data)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !isPending) onClose() }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Plant" : "Add New Plant"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Update details for "${plant?.plant_name}".`
              : "Fill in the details to register a new plant."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="plant-name">
              Plant Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="plant-name"
              placeholder="e.g. Solan Manufacturing Unit"
              value={formData.plant_name}
              onChange={(e) => handleFieldChange("plant_name", e.target.value)}
              aria-invalid={!!errors.plant_name}
              disabled={isPending}
            />
            {errors.plant_name && (
              <p className="text-xs text-destructive">{errors.plant_name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="location">
              Location <span className="text-destructive">*</span>
            </Label>
            <Input
              id="location"
              placeholder="e.g. Mumbai"
              value={formData.location}
              onChange={(e) => handleFieldChange("location", e.target.value)}
              aria-invalid={!!errors.location}
              disabled={isPending}
            />
            {errors.location && (
              <p className="text-xs text-destructive">{errors.location}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : isEditing ? "Save Changes" : "Create Plant"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

const PlantManagement = () => {
  const [modal, setModal] = useState<ModalState>(null)
  const [plantToDelete, setPlantToDelete] = useState<Plant | null>(null)
  const { data: plants = [], isLoading, isError, error } = usePlants()
  const deletePlantMutation = useDeletePlant({
    onSuccess: () => setPlantToDelete(null),
  })

  const [searchQuery, setSearchQuery] = useState("")
  const [sorting, setSorting] = useState<SortingState>([])

  // ── Filtered data ──────────────────────────────────────────────────────────

  const filteredPlants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return plants.filter((plant) =>
      !q ||
      plant.plant_name.toLowerCase().includes(q) ||
      String(plant.id).includes(q) ||
      plant.location.toLowerCase().includes(q)
    )
  }, [plants, searchQuery])

  // ── Handlers ───────────────────────────────────────────────────────────────

  function confirmDelete() {
    if (!plantToDelete) return
    deletePlantMutation.mutate(plantToDelete.id)
  }

  // ── Table columns ──────────────────────────────────────────────────────────

  const columns: ColumnDef<Plant>[] = [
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
      accessorKey: "plant_name",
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
        <span className="font-medium">{row.original.plant_name}</span>
      ),
    },
    {
      accessorKey: "location",
      header: "Location",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.location}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <RowActions
          plant={row.original}
          onView={(p) => setModal({ type: "view", plant: p })}
          onEdit={(p) => setModal({ type: "edit", plant: p })}
          onDelete={(p) => setPlantToDelete(p)}
        />
      ),
      enableSorting: false,
      size: 48,
    },
  ]

  // ── Table instance ─────────────────────────────────────────────────────────

  const table = useReactTable<Plant>({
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
        <Button onClick={() => setModal({ type: "add" })}>
          <PlusIcon />
          Add Plant
        </Button>
      </div>

      {isError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {getErrorMessage(error, "Failed to load plants.")}
        </div>
      )}

      {/* Toolbar */}
      {isLoading ? (
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-48" />
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="relative flex-1 min-w-48 max-w-xs">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search by name, ID, or location…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        {isLoading ? (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead><Skeleton className="h-4 w-16" /></TableHead>
                <TableHead><Skeleton className="h-4 w-32" /></TableHead>
                <TableHead><Skeleton className="h-4 w-24" /></TableHead>
                <TableHead><Skeleton className="h-4 w-8" /></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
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
        )}
      </div>

      {/* Pagination */}
      {!isLoading && totalRows > 0 && (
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

      {/* View modal */}
      <PlantViewModal
        open={modal?.type === "view"}
        plant={modal?.type === "view" ? modal.plant : null}
        onClose={() => setModal(null)}
        onEdit={(p) => setModal({ type: "edit", plant: p })}
        onDelete={(p) => setPlantToDelete(p)}
      />

      {/* Form modal (add / edit) */}
      <PlantFormModal
        open={modal?.type === "add" || modal?.type === "edit"}
        mode={modal?.type === "edit" ? "edit" : "add"}
        plant={modal?.type === "edit" ? modal.plant : undefined}
        onClose={() => setModal(null)}
      />

      {/* Delete confirmation modal */}
      <Dialog open={!!plantToDelete} onOpenChange={(open) => { if (!open) setPlantToDelete(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Plant</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">"{plantToDelete?.plant_name}"</span>?{" "}
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlantToDelete(null)} disabled={deletePlantMutation.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deletePlantMutation.isPending}>
              {deletePlantMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default PlantManagement