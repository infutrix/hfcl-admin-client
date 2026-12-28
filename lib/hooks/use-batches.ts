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
import { batchKeys } from "@/lib/queries/query-keys"
import BatchesRoute from "@/lib/routes/batches.route"
import type {
  Batch,
  BatchListItem,
  CreateBatchPayload,
  UpdateBatchPayload,
} from "@/lib/schema/batch.schema"

const BATCHES_LIST_STALE_TIME = 5 * 60 * 1000

export function useBatches(): UseQueryResult<BatchListItem[], Error> {
  return useQuery({
    queryKey: batchKeys.list(),
    queryFn: async () => {
      const data = await BatchesRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: BATCHES_LIST_STALE_TIME,
  })
}

export function useBatch(id?: number | string): UseQueryResult<Batch, Error> {
  return useQuery({
    queryKey: batchKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await BatchesRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("Batch details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

type CreateBatchOptions = UseMutationOptions<Batch, Error, CreateBatchPayload>

export function useCreateBatch(options?: CreateBatchOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateBatchPayload) => BatchesRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Batch "${data.batch}" created successfully.`)
      await queryClient.invalidateQueries({ queryKey: batchKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create batch."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateBatchVariables = {
  id: number | string
  data: UpdateBatchPayload
}

type UpdateBatchOptions = UseMutationOptions<Batch, Error, UpdateBatchVariables>

export function useUpdateBatch(options?: UpdateBatchOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateBatchVariables) => BatchesRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Batch updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: batchKeys.list() }),
        queryClient.invalidateQueries({ queryKey: batchKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update batch."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteBatchOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteBatch(options?: DeleteBatchOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => BatchesRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Batch deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: batchKeys.list() }),
        queryClient.invalidateQueries({ queryKey: batchKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete batch."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}

/** Frees a picked-up batch so any tester can pick it up again in the testing app. */
export function useReleaseBatch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => BatchesRoute.release(id),
    onSuccess: async (data, id) => {
      toast.success(`Batch "${data.batch}" released. Any tester can pick it up now.`)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: batchKeys.list() }),
        queryClient.invalidateQueries({ queryKey: batchKeys.detail(id) }),
      ])
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to release batch."))
    },
  })
}
