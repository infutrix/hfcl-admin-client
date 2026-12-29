"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
} from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCustomer,
  useDeleteCustomer,
  useUpdateCustomer,
} from "@/lib/hooks/use-customers"
import type { Customer } from "@/lib/schema/customer.schema"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

function StatusBadge({ status }: { status: Customer["status"] }) {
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

function DetailItem({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value || "-"}</p>
    </div>
  )
}

export function CustomerViewPage({ customerId }: { customerId: string }) {
  const router = useRouter()
  const { data: customer, isLoading, isError, error } = useCustomer(customerId)
  const updateCustomerMutation = useUpdateCustomer()
  const deleteCustomerMutation = useDeleteCustomer({
    onSuccess: () => {
      router.push("/customer-management")
    },
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading customer details...</p>
      </div>
    )
  }

  if (isError || !customer) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isError ? getErrorMessage(error, "Customer not found.") : "Customer not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/customer-management">Back to Customer Registry</Link>
        </Button>
      </div>
    )
  }

  function handleToggleStatus() {
    if (!customer) return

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

  function handleDelete() {
    if (!customer) return

    toast.warning(`Delete "${customer.name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => deleteCustomerMutation.mutate(customer.id),
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/customer-management" className="transition-colors hover:text-foreground">
          Customer Registry
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="max-w-xs truncate font-medium text-foreground">{customer.name}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[1.625rem] leading-tight font-semibold">{customer.name}</h1>
              <StatusBadge status={customer.status} />
            </div>
            <p className="mt-0.5 font-mono text-sm text-muted-foreground">#{customer.id}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleToggleStatus}>
            {customer.status ? (
              <>
                <PowerOffIcon />Deactivate
              </>
            ) : (
              <>
                <PowerIcon />Activate
              </>
            )}
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2Icon />Delete
          </Button>
          <Button size="sm" onClick={() => router.push(`/customer-management/${customer.id}/edit`)}>
            <PencilIcon />Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4 rounded-xl bg-card shadow-card ring-1 ring-border p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Customer Identity
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="System ID" value={String(customer.id)} mono />
            <DetailItem label="Name" value={customer.name} />
            <DetailItem label="Company" value={customer.company_name} />
            <DetailItem label="Email" value={customer.email} />
            <DetailItem label="Phone" value={customer.phone} mono />
            <DetailItem label="Address" value={customer.address} />
          </div>
        </div>

        <div className="space-y-4 rounded-xl bg-card shadow-card ring-1 ring-border p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Audit Information
          </h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Created" value={formatDate(customer.created_at)} />
            <DetailItem label="Last Updated" value={formatDate(customer.updated_at)} />
            <DetailItem
              label="Created By"
              value={customer.created_by?.id !== undefined ? String(customer.created_by.id) : "N/A"}
              mono
            />
            <DetailItem
              label="Modified By"
              value={customer.modified_by?.id !== undefined ? String(customer.modified_by.id) : "N/A"}
              mono
            />
            <DetailItem label="Deleted Flag" value={customer.deleted ? "Yes" : "No"} />
          </div>
        </div>
      </div>

      {!customer.status && (
        <p className="text-xs text-muted-foreground">
          * This customer is currently inactive and may be hidden in dependent workflows.
        </p>
      )}
    </div>
  )
}
