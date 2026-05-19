"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryResult,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { customerKeys } from "@/lib/queries/query-keys"
import CustomerRoute from "@/lib/routes/customer.route"
import type {
  Customer,
  CustomerListItem,
  CreateCustomerPayload,
  UpdateCustomerPayload,
} from "@/lib/schema/customer.schema"

const CUSTOMERS_LIST_STALE_TIME = 5 * 60 * 1000

export function useCustomers(): UseQueryResult<CustomerListItem[], Error> {
  return useQuery({
    queryKey: customerKeys.list(),
    queryFn: async () => {
      const data = await CustomerRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: CUSTOMERS_LIST_STALE_TIME,
  })
}

export function useCustomer(id?: number | string): UseQueryResult<Customer, Error> {
  return useQuery({
    queryKey: customerKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await CustomerRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("Customer details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

type CreateCustomerOptions = UseMutationOptions<Customer, Error, CreateCustomerPayload>

export function useCreateCustomer(options?: CreateCustomerOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCustomerPayload) => CustomerRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Customer "${data.name}" created successfully.`)
      await queryClient.invalidateQueries({ queryKey: customerKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create customer."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateCustomerVariables = {
  id: number | string
  data: UpdateCustomerPayload
}

type UpdateCustomerOptions = UseMutationOptions<Customer, Error, UpdateCustomerVariables>

export function useUpdateCustomer(options?: UpdateCustomerOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateCustomerVariables) => CustomerRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Customer updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: customerKeys.list() }),
        queryClient.invalidateQueries({ queryKey: customerKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update customer."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteCustomerOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteCustomer(options?: DeleteCustomerOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => CustomerRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Customer deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: customerKeys.list() }),
        queryClient.invalidateQueries({ queryKey: customerKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete customer."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}
