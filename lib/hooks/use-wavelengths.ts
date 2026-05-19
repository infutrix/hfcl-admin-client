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
import { wavelengthKeys } from "@/lib/queries/query-keys"
import WavelengthRoute from "@/lib/routes/wavelength.route"
import type {
  CreateWavelengthPayload,
  CreateWavelengthResponse,
  UpdateWavelengthPayload,
  WavelengthConfigWithWavelength,
  Wavelength,
  WavelengthWithConfigs,
} from "@/lib/schema/wavelenght.schema"

const WAVELENGTH_LIST_STALE_TIME = 5 * 60 * 1000

export function useWavelengths(): UseQueryResult<Wavelength[], Error> {
  return useQuery({
    queryKey: wavelengthKeys.list(),
    queryFn: async () => {
      const data = await WavelengthRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: WAVELENGTH_LIST_STALE_TIME,
  })
}

export function useWavelengthConfigs(): UseQueryResult<WavelengthConfigWithWavelength[], Error> {
  return useQuery({
    queryKey: wavelengthKeys.configList(),
    queryFn: async () => {
      const data = await WavelengthRoute.getAllConfigs()
      return Array.isArray(data) ? data : []
    },
    staleTime: WAVELENGTH_LIST_STALE_TIME,
  })
}

export function useWavelength(id?: number | string): UseQueryResult<WavelengthWithConfigs, Error> {
  return useQuery({
    queryKey: wavelengthKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await WavelengthRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("Wavelength details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

type CreateWavelengthWithConfigsOptions = UseMutationOptions<
  CreateWavelengthResponse,
  Error,
  CreateWavelengthPayload
>

export function useCreateWavelengthWithConfigs(options?: CreateWavelengthWithConfigsOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateWavelengthPayload) =>
      WavelengthRoute.createWithConfigs(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Wavelength ${data.value} ${data.wavelength_unit} created successfully.`)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.list() }),
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.configList() }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create wavelength."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateWavelengthWithConfigsVariables = {
  id: number | string
  data: UpdateWavelengthPayload
}

type UpdateWavelengthWithConfigsOptions = UseMutationOptions<
  CreateWavelengthResponse,
  Error,
  UpdateWavelengthWithConfigsVariables
>

export function useUpdateWavelengthWithConfigs(options?: UpdateWavelengthWithConfigsOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateWavelengthWithConfigsVariables) =>
      WavelengthRoute.updateWithConfigs(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Wavelength updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.list() }),
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.configList() }),
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update wavelength."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteWavelengthOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteWavelength(options?: DeleteWavelengthOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => WavelengthRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Wavelength deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.list() }),
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.configList() }),
        queryClient.invalidateQueries({ queryKey: wavelengthKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete wavelength."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}
