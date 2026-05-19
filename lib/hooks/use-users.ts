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
import { userKeys, userRoleKeys } from "@/lib/queries/query-keys"
import UserRoleRoute from "@/lib/routes/user-role.route"
import UserRoute from "@/lib/routes/user.route"
import type { UserRole } from "@/lib/schema/user-role.schema"
import type {
  ApiUser,
  CreateUserApiPayload,
  UpdateUserApiPayload,
} from "@/lib/schema/user.schema"

const USERS_LIST_STALE_TIME = 5 * 60 * 1000

export function useUsers(): UseQueryResult<ApiUser[], Error> {
  return useQuery({
    queryKey: userKeys.list(),
    queryFn: async () => {
      const data = await UserRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: USERS_LIST_STALE_TIME,
  })
}

export function useUser(id?: number | string): UseQueryResult<ApiUser, Error> {
  return useQuery({
    queryKey: userKeys.detail(id ?? ""),
    queryFn: async () => {
      const data = await UserRoute.getById(id as number | string)
      if (!data || typeof data !== "object") {
        throw new Error("User details are unavailable.")
      }
      return data
    },
    enabled: id !== undefined && id !== null && String(id).length > 0,
    staleTime: 60 * 1000,
  })
}

export function useUserRoles(): UseQueryResult<UserRole[], Error> {
  return useQuery({
    queryKey: userRoleKeys.list(),
    queryFn: async () => {
      const data = await UserRoleRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: USERS_LIST_STALE_TIME,
  })
}

type CreateUserOptions = UseMutationOptions<ApiUser, Error, CreateUserApiPayload>

export function useCreateUser(options?: CreateUserOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateUserApiPayload) => UserRoute.create(data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success(`User "${data.first_name} ${data.last_name}" created successfully.`)
      await queryClient.invalidateQueries({ queryKey: userKeys.list() })
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to create user."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type UpdateUserVariables = {
  id: number | string
  data: UpdateUserApiPayload
}

type UpdateUserOptions = UseMutationOptions<ApiUser, Error, UpdateUserVariables>

export function useUpdateUser(options?: UpdateUserOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: UpdateUserVariables) => UserRoute.update(id, data),
    onSuccess: async (data, variables, onMutateResult, context) => {
      toast.success("User updated successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: userKeys.list() }),
        queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.id) }),
      ])
      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to update user."))
      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}

type DeleteUserOptions = UseMutationOptions<void, Error, number | string>

export function useDeleteUser(options?: DeleteUserOptions) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number | string) => UserRoute.delete(id),
    onSuccess: async (data, id, onMutateResult, context) => {
      toast.success("User deleted successfully.")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: userKeys.list() }),
        queryClient.invalidateQueries({ queryKey: userKeys.detail(id) }),
      ])
      options?.onSuccess?.(data, id, onMutateResult, context)
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error(getErrorMessage(error, "Failed to delete user."))
      options?.onError?.(error, id, onMutateResult, context)
    },
  })
}