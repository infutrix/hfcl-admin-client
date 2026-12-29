"use client"

import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { fiberTypeKeys } from "@/lib/queries/query-keys"
import FiberTypeRoute, {
  type FiberType,
  type FiberTypeFormData,
  type FiberTypeWithUsage,
} from "@/lib/routes/fiber-type.route"

export function useFiberTypes(): UseQueryResult<FiberType[], Error> {
  return useQuery({
    queryKey: fiberTypeKeys.list(),
    queryFn: async () => {
      const data = await FiberTypeRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: 5 * 60 * 1000,
  })
}

/** The list with each type's batch count, for the Fiber Types page. */
export function useFiberTypesWithUsage(): UseQueryResult<FiberTypeWithUsage[], Error> {
  return useQuery({
    queryKey: fiberTypeKeys.withUsage(),
    queryFn: async () => {
      const data = await FiberTypeRoute.getAllWithUsage()
      return Array.isArray(data) ? data : []
    },
    staleTime: 60 * 1000,
  })
}

/** Creates when `id` is absent, otherwise updates. */
export function useSaveFiberType() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: FiberTypeFormData }) =>
      id ? FiberTypeRoute.update(id, data) : FiberTypeRoute.create(data),
    onSuccess: async (data, { id }) => {
      toast.success(id ? `Fiber type "${data.name}" updated.` : `Fiber type "${data.name}" added.`)
      await queryClient.invalidateQueries({ queryKey: fiberTypeKeys.all })
    },
  })
}

export function useDeleteFiberType() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fiberType: FiberType) => FiberTypeRoute.delete(fiberType.id),
    onSuccess: async (_data, fiberType) => {
      toast.success(`Fiber type "${fiberType.name}" deleted.`)
      await queryClient.invalidateQueries({ queryKey: fiberTypeKeys.all })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to delete the fiber type."))
    },
  })
}
