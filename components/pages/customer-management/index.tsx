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
  useCustomers,
  useDeleteCustomer,
  useUpdateCustomer,
} from "@/lib/hooks/use-customers"
import type { CustomerListItem } from "@/lib/schema/customer.schema"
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

interface RowActionsProps {
  customer: CustomerListItem
  onView: (customer: CustomerListItem) => void
  onEdit: (customer: CustomerListItem) => void
  onToggleStatus: (customer: CustomerListItem) => void
  onDelete: (customer: CustomerListItem) => void
}

function RowActions({ customer, onView, onEdit, onToggleStatus, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open actions">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onView(customer)}>
          <EyeIcon />View details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(customer)}>
          <PencilIcon />Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onToggleStatus(customer)}>
          {customer.status ? (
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
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(customer)}>
          <Trash2Icon />Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const CustomerManagement = () => {
  const router = useRouter()
  const [customerToDelete, setCustomerToDelete] = useState<CustomerListItem | null>(null)
  const { data: customers = [], isLoading, isError, error, refetch } = useCustomers()
  const updateCustomerMutation = useUpdateCustomer()
  const deleteCustomerMutation = useDeleteCustomer({
    onSuccess: () => setCustomerToDelete(null),
  })
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return customers.filter((customer) => {
      const matchesSearch =
        !q ||
        (customer?.name ?? "").toLowerCase().includes(q) ||
        (customer?.phone ?? "").toLowerCase().includes(q) ||
        (customer?.email ?? "").toLowerCase().includes(q) ||
        (customer?.company_name ?? "").toLowerCase().includes(q) ||
        (customer?.address ?? "").toLowerCase().includes(q)

      const matchesStatus =
        statusFilter === "all" || (statusFilter === "active" ? customer.status : !customer.status)

      return matchesSearch && matchesStatus
    })
  }, [customers, searchQuery, statusFilter])

  function handleView(customer: CustomerListItem) {
    router.push(`/customer-management/${customer.id}`)
  }

  function handleEdit(customer: CustomerListItem) {
    router.push(`/customer-management/${customer.id}/edit`)
  }

  function handleAddNew() {
    router.push("/customer-management/add")
  }

  function handleToggleStatus(customer: CustomerListItem) {
    updateCustomerMutation.mutate({
      id: customer.id,
      data: {
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        company_name: customer.company_name,
        address: customer.address,
        status: !customer.status,
      },
    })
  }

  function confirmDelete() {
    if (!customerToDelete) return
    deleteCustomerMutation.mutate(customerToDelete.id)
  }

  const columns: ColumnDef<CustomerListItem>[] = [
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
          Name <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: "company_name",
      header: "Company",
      cell: ({ row }) => <span>{row.original.company_name || "-"}</span>,
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone || "-"}</span>,
    },
    {
      accessorKey: "email",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-auto px-2"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Email <ArrowUpDownIcon className="ml-1 size-3.5 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.email || "-"}</span>,
    },
    {
      accessorKey: "address",
      header: "Address",
      cell: ({ row }) => (
        <span className="line-clamp-1 max-w-72 text-sm text-muted-foreground">{row.original.address || "-"}</span>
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
          customer={row.original}
          onView={handleView}
          onEdit={handleEdit}
          onToggleStatus={handleToggleStatus}
          onDelete={setCustomerToDelete}
        />
      ),
      enableSorting: false,
      size: 48,
    },
  ]

  const table = useReactTable<CustomerListItem>({
    data: filteredCustomers,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const { pageIndex, pageSize } = table.getState().pagination
  const totalRows = filteredCustomers.length
  const fromRow = pageIndex * pageSize + 1
  const toRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  if (isLoading) {
    return <LoadingState title="Loading customers" description="Fetching customer registry data..." />
  }

  if (isError) {
    return (
      <ErrorState
        description={getErrorMessage(error, "We couldn't load customers.")}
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
          <h1 className="text-[1.625rem] leading-tight font-semibold">Customer Registry</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage customer profiles, contact details, and activation status
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <PlusIcon />Add Customer
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total Customers" value={customers.length} />
        <SummaryCard
          label="Active"
          value={customers.filter((customer) => customer.status === true).length}
          highlight="green"
        />
        <SummaryCard
          label="Inactive"
          value={customers.filter((customer) => customer.status === false).length}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs min-w-48 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, company, email, phone..."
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
                  No customers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {fromRow}-{toRow} of {totalRows} {totalRows === 1 ? "customer" : "customers"}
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
        open={!!customerToDelete}
        onOpenChange={(open) => {
          if (!open) setCustomerToDelete(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Customer</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete
              <span className="font-medium text-foreground"> &quot;{customerToDelete?.name}&quot;</span>? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCustomerToDelete(null)}
              disabled={deleteCustomerMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteCustomerMutation.isPending}
            >
              {deleteCustomerMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CustomerManagement