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
import { cableProfileKeys } from "@/lib/queries/query-keys"
import CableProfileRoute from "@/lib/routes/cable-profile.route"
import type {
  CableProfile,
  CableProfileColorsResponse,
  CableProfileCreatePayload,
  CableProfileListItem,
  CableProfileUpdatePayload,
} from "@/lib/schema/cable-profile.schema"

const CABLE_PROFILES_LIST_STALE_TIME = 5 * 60 * 1000

export function useCableProfiles(): UseQueryResult<CableProfileListItem[], Error> {
  return useQuery({
    queryKey: cableProfileKeys.list(),
    queryFn: async () => {
      const data = await CableProfileRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: CABLE_PROFILES_LIST_STALE_TIME,
  })
}

export function useCableProfile(id?: number | string): UseQueryResult<CableProfile, Error> {
  return useQuery({
    queryKey: cableProfileKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await CableProfileRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("Cable profile details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

export function useCableProfileColors(): UseQueryResult<CableProfileColorsResponse, Error> {
  return useQuery({
    queryKey: cableProfileKeys.profileColors(),
    queryFn: async () => {
      const data = await CableProfileRoute.getProfileColors()
      if (!data || typeof data !== "object") {
        throw new Error("Cable profile templates are unavailable.")
      }
      return data
    },
    staleTime: CABLE_PROFILES_LIST_STALE_TIME,
  })
}

type CreateCableProfileOptions = UseMutationOptions<CableProfile, Error, CableProfileCreatePayload>

export function useCreateCableProfile(options?: CreateCableProfileOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CableProfileCreatePayload) => CableProfileRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`Cable profile "${data.cable_profile_name}" created successfully.`)
      await queryClient.invalidateQueries({ queryKey: cableProfileKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create cable profile."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateCableProfileVariables = {
  id: number | string
  data: CableProfileUpdatePayload
}

type UpdateCableProfileOptions = UseMutationOptions<
  CableProfile,
  Error,
  UpdateCableProfileVariables
>

export function useUpdateCableProfile(options?: UpdateCableProfileOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateCableProfileVariables) => CableProfileRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("Cable profile updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cableProfileKeys.list() }),
        queryClient.invalidateQueries({ queryKey: cableProfileKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update cable profile."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteCableProfileOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteCableProfile(options?: DeleteCableProfileOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => CableProfileRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("Cable profile deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cableProfileKeys.list() }),
        queryClient.invalidateQueries({ queryKey: cableProfileKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete cable profile."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}