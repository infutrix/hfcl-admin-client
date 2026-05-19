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
import { otdrKeys } from "@/lib/queries/query-keys"
import OtdrRoute from "@/lib/routes/otdr.route"
import type { OtdrDevice, OtdrFormData } from "@/lib/schema/otdr.schema"

const OTDR_LIST_STALE_TIME = 5 * 60 * 1000

export function useOtdrDevices(): UseQueryResult<OtdrDevice[], Error> {
  return useQuery({
    queryKey: otdrKeys.list(),
    queryFn: async () => {
      const data = await OtdrRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: OTDR_LIST_STALE_TIME,
  })
}

export function useOtdrDevice(id?: number | string): UseQueryResult<OtdrDevice, Error> {
  return useQuery({
    queryKey: otdrKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await OtdrRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("OTDR device details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

type CreateOtdrOptions = UseMutationOptions<OtdrDevice, Error, OtdrFormData>

export function useCreateOtdrDevice(options?: CreateOtdrOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: OtdrFormData) => OtdrRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Device "${data.device_name}" registered with ID ${data.id}.`)
      await queryClient.invalidateQueries({ queryKey: otdrKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create device."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateOtdrVariables = {
  id: number | string
  data: OtdrFormData
}

type UpdateOtdrOptions = UseMutationOptions<OtdrDevice, Error, UpdateOtdrVariables>

export function useUpdateOtdrDevice(options?: UpdateOtdrOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateOtdrVariables) => OtdrRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Device updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: otdrKeys.list() }),
        queryClient.invalidateQueries({ queryKey: otdrKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update device."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteOtdrOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteOtdrDevice(options?: DeleteOtdrOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => OtdrRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Device deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: otdrKeys.list() }),
        queryClient.invalidateQueries({ queryKey: otdrKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete device."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}