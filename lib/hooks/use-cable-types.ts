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
import { cableTypeKeys } from "@/lib/queries/query-keys"
import CableTypeRoute from "@/lib/routes/cable-type.route"
import type {
  CableType,
  CableTypeCreatePayload,
  CableTypeListItem,
  CableTypeUpdatePayload,
} from "@/lib/schema/cable-type.schema"

const CABLE_TYPES_LIST_STALE_TIME = 5 * 60 * 1000

export function useCableTypes(): UseQueryResult<CableTypeListItem[], Error> {
  return useQuery({
    queryKey: cableTypeKeys.list(),
    queryFn: async () => {
      const data = await CableTypeRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: CABLE_TYPES_LIST_STALE_TIME,
  })
}

export function useCableType(id?: number | string): UseQueryResult<CableType, Error> {
  return useQuery({
    queryKey: cableTypeKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await CableTypeRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("Cable type details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

type CreateCableTypeOptions = UseMutationOptions<CableType, Error, CableTypeCreatePayload>

export function useCreateCableType(options?: CreateCableTypeOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CableTypeCreatePayload) => CableTypeRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Cable type "${data.name}" created successfully.`)
      await queryClient.invalidateQueries({ queryKey: cableTypeKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create cable type."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateCableTypeVariables = {
  id: number | string
  data: CableTypeUpdatePayload
}

type UpdateCableTypeOptions = UseMutationOptions<CableType, Error, UpdateCableTypeVariables>

export function useUpdateCableType(options?: UpdateCableTypeOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateCableTypeVariables) => CableTypeRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Cable type updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cableTypeKeys.list() }),
        queryClient.invalidateQueries({ queryKey: cableTypeKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update cable type."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteCableTypeOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteCableType(options?: DeleteCableTypeOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => CableTypeRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Cable type deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cableTypeKeys.list() }),
        queryClient.invalidateQueries({ queryKey: cableTypeKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete cable type."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}
