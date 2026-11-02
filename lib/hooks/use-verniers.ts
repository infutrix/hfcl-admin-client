"use client"

import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { vernierKeys } from "@/lib/queries/query-keys"
import VernierRoute from "@/lib/routes/vernier.route"
import type { Vernier, VernierFormData } from "@/lib/schema/vernier.schema"

export function useVerniers(): UseQueryResult<Vernier[], Error> {
  return useQuery({
    queryKey: vernierKeys.list(),
    queryFn: async () => {
      const data = await VernierRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: 60 * 1000,
  })
}

/** Creates when `id` is absent, otherwise updates. */
export function useSaveVernier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: Partial<VernierFormData> }) =>
      id ? VernierRoute.update(id, data) : VernierRoute.create(data as VernierFormData),
    onSuccess: async (data, { id }) => {
      toast.success(id ? `Vernier "${data.vernier_no}" updated.` : `Vernier "${data.vernier_no}" added.`)
      await queryClient.invalidateQueries({ queryKey: vernierKeys.all })
    },
    onError: (error, { id }) => {
      toast.error(getErrorMessage(error, id ? "Failed to update vernier." : "Failed to add vernier."))
    },
  })
}

export function useDeleteVernier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (vernier: Vernier) => VernierRoute.delete(vernier.id),
    onSuccess: async (_data, vernier) => {
      toast.success(`Vernier "${vernier.vernier_no}" deleted.`)
      await queryClient.invalidateQueries({ queryKey: vernierKeys.all })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to delete vernier."))
    },
  })
}
