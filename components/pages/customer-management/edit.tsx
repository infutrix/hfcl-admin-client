"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import {
  createCustomerSchema,
  type CreateCustomerPayload,
  type Customer,
} from "@/lib/schema/customer.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useCreateCustomer,
  useCustomer,
  useUpdateCustomer,
} from "@/lib/hooks/use-customers"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

type CustomerFormState = CreateCustomerPayload

const EMPTY_FORM: CustomerFormState = {
  name: "",
  phone: "",
  email: "",
  company_name: "",
  address: "",
  status: true,
}

function buildFormFromCustomer(customer: Customer): CustomerFormState {
  return {
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    company_name: customer.company_name,
    address: customer.address,
    status: customer.status,
  }
}

export function CustomerFormPage({
  customerId,
}: {
  customerId?: string
  initialData?: Customer | null
}) {
  const isEditing = !!customerId
  const {
    data: customer,
    isLoading: isCustomerLoading,
    isError: isCustomerError,
    error: customerError,
  } = useCustomer(isEditing ? customerId : undefined)

  if (isEditing && isCustomerLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading customer...</p>
      </div>
    )
  }

  if (isEditing && (isCustomerError || !customer)) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isCustomerError
            ? getErrorMessage(customerError, "Customer not found.")
            : "Customer not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/customer-management">Back to Customer Registry</Link>
        </Button>
      </div>
    )
  }

  // Keyed so the form starts again from the loaded customer instead of syncing it in an effect.
  return <CustomerForm key={customer?.id ?? "new"} customerId={customerId} customer={customer ?? null} />
}

function CustomerForm({ customerId, customer }: { customerId?: string; customer: Customer | null }) {
  const router = useRouter()
  const isEditing = !!customerId

  const createCustomerMutation = useCreateCustomer({
    onSuccess: () => router.push("/customer-management"),
  })
  const updateCustomerMutation = useUpdateCustomer({
    onSuccess: (_updated, variables) => router.push(`/customer-management/${variables.id}`),
  })

  const [formData, setFormData] = useState<CustomerFormState>(() =>
    customer ? buildFormFromCustomer(customer) : EMPTY_FORM
  )
  const [errors, setErrors] = useState<Partial<Record<keyof CreateCustomerPayload, string>>>({})

  function handleFieldChange(field: keyof CustomerFormState, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field as keyof CreateCustomerPayload]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = createCustomerSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof CreateCustomerPayload, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof CreateCustomerPayload
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    if (isEditing && customerId) {
      updateCustomerMutation.mutate({ id: customerId, data: result.data })
    } else {
      createCustomerMutation.mutate(result.data)
    }
  }

  const isSubmitting = createCustomerMutation.isPending || updateCustomerMutation.isPending

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/customer-management" className="transition-colors hover:text-foreground">
          Customer Registry
        </Link>
        {isEditing && customer && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <Link
              href={`/customer-management/${customer.id}`}
              className="max-w-xs truncate transition-colors hover:text-foreground"
            >
              {customer.name}
            </Link>
          </>
        )}
        <ChevronRightIcon className="size-3.5" />
        <span className="font-medium text-foreground">{isEditing ? "Edit" : "Add Customer"}</span>
      </nav>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeftIcon />
        </Button>
        <div>
          <h1 className="text-xl font-semibold">{isEditing ? "Edit Customer" : "Add New Customer"}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isEditing
              ? `Update details for ${customer?.name}`
              : "Fill in the details to register a new customer."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border/60 bg-card p-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="customer-name">
              Customer Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="customer-name"
              placeholder="e.g. Acme Corp"
              value={formData.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="company-name">
              Company Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="company-name"
              placeholder="e.g. Acme Corporation Ltd."
              value={formData.company_name}
              onChange={(e) => handleFieldChange("company_name", e.target.value)}
              aria-invalid={!!errors.company_name}
            />
            {errors.company_name && <p className="text-xs text-destructive">{errors.company_name}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="phone">
              Phone <span className="text-destructive">*</span>
            </Label>
            <Input
              id="phone"
              placeholder="e.g. +91-9876543210"
              value={formData.phone}
              onChange={(e) => handleFieldChange("phone", e.target.value)}
              aria-invalid={!!errors.phone}
            />
            {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. acme@example.com"
              value={formData.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              aria-invalid={!!errors.email}
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="address">
            Address <span className="text-destructive">*</span>
          </Label>
          <Input
            id="address"
            placeholder="e.g. 123 Main Street, Mumbai, MH 400001"
            value={formData.address}
            onChange={(e) => handleFieldChange("address", e.target.value)}
            aria-invalid={!!errors.address}
          />
          {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="status"
              checked={formData.status}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, status: checked === true }))
              }
            />
            <span className="text-sm">{formData.status ? "Active" : "Inactive"}</span>
          </div>
          {errors.status && <p className="text-xs text-destructive">{errors.status}</p>}
        </div>

        <Separator />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? isEditing
                ? "Saving..."
                : "Creating..."
              : isEditing
                ? "Save Changes"
                : "Create Customer"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
