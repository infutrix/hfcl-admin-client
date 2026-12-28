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
  PlusIcon,
  SearchIcon,
} from "lucide-react"
import Link from "next/link"

import { getErrorMessage } from "@/lib/helper/apiClient"
import { isAdmin, useSessionUser } from "@/lib/auth/session-user"
import { useBatchCableProfiles } from "@/lib/hooks/use-batch-cables"
import type { BatchCableProfileListItem } from "@/lib/schema/batch-cable.schema"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Input } from "@/components/ui/input"
import { LoadingState } from "@/components/ui/loading-state"
import { VerificationBadge, verifierName } from "./verification"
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
      <p className={`mt-1 text-2xl font-semibold ${highlight === "green" ? "text-green-600 dark:text-green-400" : ""}`}>
        {value}
      </p>
    </div>
  )
}

interface RowActionsProps {
  profile: BatchCableProfileListItem
  onView: (profile: BatchCableProfileListItem) => void
}

function RowActions({ profile, onView }: RowActionsProps) {
  return (
    <Button variant="ghost" size="icon-sm" aria-label="View details" onClick={() => onView(profile)}>
      <EyeIcon />
    </Button>
  )
}

const BatchCable = ({ isDashboard }: { isDashboard?: boolean }) => {
  const router = useRouter()
  const canCreateBatch = isAdmin(useSessionUser())
  const { data: profiles = [], isLoading, isError, error, refetch } = useBatchCableProfiles()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return profiles.filter((profile) => {
      const matchesSearch =
        !q ||
        String(profile.id).includes(q) ||
        (profile.batch_name ?? "").toLowerCase().includes(q) ||
        (profile.batch?.batch ?? "").toLowerCase().includes(q) ||
        (profile.cable_type?.name ?? "").toLowerCase().includes(q) ||
        (profile.cable_profile?.cable_profile_name ?? "").toLowerCase().includes(q) ||
        (profile.customer?.name ?? "").toLowerCase().includes(q) ||
        (profile.sfg_stage?.name ?? "").toLowerCase().includes(q) ||
        (profile.otdr_device?.device_name ?? "").toLowerCase().includes(q)

      const matchesStatus =
        statusFilter === "all" || (statusFilter === "active" ? profile.status : !profile.status)

      return matchesSearch && matchesStatus
    })
  }, [profiles, searchQuery, statusFilter])

  function handleView(profile: BatchCableProfileListItem) {
    router.push(`/batch-cable/${profile.id}`)
  }

  const columns: ColumnDef<BatchCableProfileListItem>[] = [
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
      accessorFn: (row) => row.batch_name,
      id: "batch_name",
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
      cell: ({ row }) => <span className="font-medium">{row.original.batch_name}</span>,
    },
    {
      accessorFn: (row) => row.cable_type?.name,
      id: "cable_type",
      header: "Cable Type",
      cell: ({ row }) => <span>{row.original.cable_type?.name ?? "-"}</span>,
    },
    {
      accessorFn: (row) => row.cable_profile?.cable_profile_name,
      id: "cable_profile",
      header: "Cable Profile",
      cell: ({ row }) => <span>{row.original.cable_profile?.cable_profile_name ?? "-"}</span>,
    },
    {
      accessorFn: (row) => row.sfg_stage?.name,
      id: "stage",
      header: "SFG Stage",
      cell: ({ row }) => <Badge variant="secondary">{row.original.sfg_stage?.name ?? "-"}</Badge>,
    },
    {
      accessorFn: (row) => row.customer?.name,
      id: "customer",
      header: "Customer",
      cell: ({ row }) => <span>{row.original.customer?.name ?? "-"}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorFn: (row) => verifierName(row.verified_by) ?? "",
      id: "verified_by",
      header: "Verification",
      cell: ({ row }) => (
        <VerificationBadge verifiedBy={verifierName(row.original.verified_by)} verifiedAt={row.original.verified_at} />
      ),
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => <RowActions profile={row.original} onView={handleView} />,
      enableSorting: false,
      size: 48,
    },
  ]

  const table = useReactTable<BatchCableProfileListItem>({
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

  if (isLoading) {
    return <LoadingState title="Loading batch cable profiles" description="Fetching batch cable profile data..." />
  }

  if (isError) {
    return (
      <ErrorState
        description={getErrorMessage(error, "We couldn't load batch cable profiles.")}
        onRetry={() => {
          void refetch()
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {
        !isDashboard && (
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold">Batch Cable Profiles</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Track mapped batch, cable, customer, stage and OTDR configuration details
              </p>
            </div>
            {canCreateBatch && (
              <Button asChild>
                <Link href="/batches/add">
                  <PlusIcon data-icon="inline-start" />
                  New Batch
                </Link>
              </Button>
            )}
          </div>
        )
      }
      {!isDashboard && (
        <div className="grid grid-cols-3 gap-4">
          <SummaryCard label="Total Records" value={profiles.length} />
          <SummaryCard label="Active" value={profiles.filter((profile) => profile.status === true).length} highlight="green" />
          <SummaryCard label="Inactive" value={profiles.filter((profile) => profile.status === false).length} />
        </div>
      )}

      {!isDashboard && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-xs min-w-48 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by batch, profile, type, stage, customer..."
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
                className={`rounded-full px-3 py-1 text-sm font-medium capitalize transition-colors ${statusFilter === filter
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      )}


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
                  No batch cable profiles found.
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
    </div>
  )
}

export default BatchCable