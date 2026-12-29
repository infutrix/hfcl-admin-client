"use client"

import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { batchFiberTestingKeys, batchKeys, dashboardKeys, reportKeys } from "@/lib/queries/query-keys"
import { batchCableProfileKeys } from "@/lib/queries/query-keys"
import BatchCableRoute from "@/lib/routes/batch-cable.route"
import type { BaseBatchFiberTestingData } from "@/lib/schema/batch-fiber-testing.schema"
import type { BatchCableProfile, BatchCableProfileListItem } from "@/lib/schema/batch-cable.schema"

const BATCH_CABLE_PROFILES_LIST_STALE_TIME = 5 * 60 * 1000

export function useBatchCableProfiles(): UseQueryResult<BatchCableProfileListItem[], Error> {
  return useQuery({
    queryKey: batchCableProfileKeys.list(),
    queryFn: async () => {
      const data = await BatchCableRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: BATCH_CABLE_PROFILES_LIST_STALE_TIME,
  })
}

export function useBatchCableProfile(id?: number | string): UseQueryResult<BatchCableProfile, Error> {
  return useQuery({
    queryKey: batchCableProfileKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await BatchCableRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("Batch cable profile details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

/** Verifies (or withdraws the verification of) a batch session. Admin / plant supervisor only. */
export function useSetBatchVerified() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, verified }: { id: number | string; verified: boolean }) =>
      verified ? BatchCableRoute.verify(id) : BatchCableRoute.unverify(id),
    onSuccess: async (_data, { verified }) => {
      toast.success(verified ? "Batch session verified." : "Verification removed.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: batchCableProfileKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
      ])
    },
    onError: (error, { verified }) => {
      toast.error(getErrorMessage(error, verified ? "Failed to verify the batch session." : "Failed to remove the verification."))
    },
  })
}

/**
 * Deletes a batch report (admin only). The batch itself stays and can be tested again. The
 * deleted report's own detail query is left alone so an open detail page does not refetch a 404
 * before it navigates away.
 */
export function useDeleteBatchReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: number | string; batchName: string }) => BatchCableRoute.remove(id),
    onSuccess: async (_data, { id, batchName }) => {
      toast.success(`Report for batch ${batchName} deleted.`)
      const deletedDetailKey = JSON.stringify(reportKeys.batchSession(id))
      const deletedDetailKeyNumeric = JSON.stringify(reportKeys.batchSession(Number(id)))
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: reportKeys.all,
          predicate: (query) => {
            const key = JSON.stringify(query.queryKey)
            return key !== deletedDetailKey && key !== deletedDetailKeyNumeric
          },
        }),
        queryClient.invalidateQueries({ queryKey: batchCableProfileKeys.all }),
        queryClient.invalidateQueries({ queryKey: batchFiberTestingKeys.all }),
        queryClient.invalidateQueries({ queryKey: batchKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ])
    },
    onError: (error, { batchName }) => {
      toast.error(getErrorMessage(error, `Failed to delete the report for batch ${batchName}.`))
    },
  })
}

  export function useSavedBatchFiberTesting(
    batchCableProfileId?: number | string
  ): UseQueryResult<BaseBatchFiberTestingData, Error> {
    return useQuery({
      queryKey: batchFiberTestingKeys.saved(batchCableProfileId ?? ""),
      queryFn: async () => {
        const data = await BatchCableRoute.getSavedFiberTesting(batchCableProfileId as number | string)
        if (!data || typeof data !== "object") {
          throw new Error("Saved batch fiber testing data is unavailable.")
        }
        return data
      },
      enabled:
        batchCableProfileId !== undefined &&
        batchCableProfileId !== null &&
        String(batchCableProfileId).length > 0,
      staleTime: 60 * 1000,
    })
  }