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
  PlusIcon,
  SearchIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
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
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useCableTypes } from "@/lib/hooks/use-cable-types"
import type { CableTypeListItem } from "@/lib/schema/cable-type.schema"

const PAGE_SIZE = 10

function AttributesCell({ attributes }: { attributes: CableTypeListItem["attributes"] }) {
  if (!attributes || attributes.length === 0) {
    return <span className="text-xs text-muted-foreground">No attributes</span>
  }

  const normalizedAttributes = (attributes as unknown[])
    .map((attribute) => {
      if (typeof attribute === "string") {
        return attribute
      }

      if (attribute && typeof attribute === "object") {
        const name = (attribute as { attribute_name?: unknown }).attribute_name
        if (typeof name === "string" && name.trim().length > 0) {
          return name
        }
      }

      return String(attribute)
    })
    .filter((attribute) => attribute.trim().length > 0)

  return (
    <div className="flex flex-wrap gap-1.5">
      {normalizedAttributes.map((attribute, index) => (
        <Badge key={`${attribute}-${index}`} variant="secondary" className="text-xs font-medium">
          {attribute}
        </Badge>
      ))}
    </div>
  )
}

const CableTypes = () => {
  const router = useRouter()
  const { data: cableTypeList = [], isLoading, isError, error, refetch } = useCableTypes()
  const [searchQuery, setSearchQuery] = useState("")
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredCableTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return cableTypeList.filter((cableType) => {
      if (!q) return true

      const nameMatch = (cableType?.name ?? "").toLowerCase().includes(q)
      const attributeMatch = (cableType?.attributes ?? []).some((attribute) =>
        (attribute ?? "").toLowerCase().includes(q)
      )

      return nameMatch || attributeMatch
    })
  }, [cableTypeList, searchQuery])

  const columns: ColumnDef<CableTypeListItem>[] = [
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
      accessorKey: "name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-auto px-2"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Cable Type
          <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.original?.name ?? "-"}</span>,
    },
    {
      id: "attributes",
      header: "Attributes",
      cell: ({ row }) => <AttributesCell attributes={row.original.attributes} />,
    },
  ]

  const table = useReactTable<CableTypeListItem>({
    data: filteredCableTypes,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredCableTypes.length
  const fromRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  if (isLoading) {
    return <LoadingState title="Loading cable types" description="Fetching cable type data..." />
  }

  if (isError) {
    return (
      <ErrorState
        description={getErrorMessage(error, "We couldn't load cable types.")}
        onRetry={() => {
          void refetch()
        }}
      />
    )
  }

  function handleAddCable() {
    router.push("/cable-types/add")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">Cable Types</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            View all cable types and quickly search by name or attributes
          </p>
        </div>
        {/* <Button onClick={handleAddCable}>
          <PlusIcon />
          Add Cable
        </Button> */}
      </div>

      {cableTypeList.length === 0 && (
        <EmptyState
          title="No cable types available"
          description="Create a cable type to get started."
          action={<Button onClick={handleAddCable}>Add Cable</Button>}
        />
      )}

      <div className="relative w-full max-w-sm">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search by cable type or attribute..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border">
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
            {table.getRowModel().rows.length > 0 ? (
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
                  No cable types found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}-{toRow} of {totalRows} {totalRows === 1 ? "cable type" : "cable types"}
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

export default CableTypes
