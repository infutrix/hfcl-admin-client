"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryResult,
} from "@tanstack/react-query"
import { toast } from "sonner"
import PlantRoute from "@/lib/routes/plant.route"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { plantKeys } from "@/lib/queries/query-keys"
import type { Plant, PlantFormData } from "@/lib/schema/plant.schema"

const PLANTS_LIST_STALE_TIME = 5 * 60 * 1000

export function usePlants(): UseQueryResult<Plant[], Error> {
  return useQuery({
    queryKey: plantKeys.list(),
    queryFn: async () => {
      const data = await PlantRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: PLANTS_LIST_STALE_TIME,
  })
}

export function usePlant(id?: number): UseQueryResult<Plant, Error> {
  return useQuery({
    queryKey: plantKeys.detail(id ?? -1),
    queryFn: async () => {
      const data = await PlantRoute.getById(id as number)
      if (!data || typeof data !== "object") {
        throw new Error("Plant details are unavailable.")
      }
      return data
    },
    enabled: Number.isInteger(id) && (id as number) > 0,
    staleTime: 60 * 1000,
  })
}

type CreatePlantOptions = UseMutationOptions<Plant, Error, PlantFormData>

export function useCreatePlant(options?: CreatePlantOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: PlantFormData) => PlantRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Plant "${data.plant_name}" created with ID ${data.id}.`)
      await queryClient.invalidateQueries({ queryKey: plantKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create plant."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdatePlantVariables = {
  id: number
  data: PlantFormData
}

type UpdatePlantOptions = UseMutationOptions<Plant, Error, UpdatePlantVariables>

export function useUpdatePlant(options?: UpdatePlantOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdatePlantVariables) => PlantRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Plant updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: plantKeys.list() }),
        queryClient.invalidateQueries({ queryKey: plantKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update plant."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeletePlantOptions = UseMutationOptions<void, Error, number>

export function useDeletePlant(options?: DeletePlantOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => PlantRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Plant deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: plantKeys.list() }),
        queryClient.invalidateQueries({ queryKey: plantKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete plant."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}