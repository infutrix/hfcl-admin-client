"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import UserRoleRoute from "@/lib/routes/user-role.route"
import UserRoute from "@/lib/routes/user.route"
import type { User, UserFormData } from "@/lib/schema/user-dummy.schema"
import type { ApiUser, CreateUserApiPayload, UpdateUserApiPayload } from "@/lib/schema/user.schema"
import type { UserRole } from "@/lib/schema/user-role.schema"

// ─── Context shape ────────────────────────────────────────────────────────────

interface UserContextValue {
  users: User[]
  userRoles: UserRole[]
  isLoading: boolean
  getUserById: (id: string) => User | undefined
  fetchUserById: (id: string) => Promise<User>
  createUser: (data: UserFormData) => Promise<User>
  updateUser: (id: string, data: UserFormData) => Promise<User>
  toggleStatus: (id: string) => Promise<void>
  deleteUser: (id: string) => Promise<void>
  refreshUsers: () => Promise<void>
}

// ─── Context ──────────────────────────────────────────────────────────────────

const UserContext = createContext<UserContextValue | null>(null)

// ─── Provider ─────────────────────────────────────────────────────────────────

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([])
  const [userRoles, setUserRoles] = useState<UserRole[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const roleById = useMemo(() => {
    return new Map(userRoles.map((r) => [r.id, r.role]))
  }, [userRoles])

  function mapApiUser(apiUser: ApiUser): User {
    const roleName = apiUser.userRole?.role ?? roleById.get(apiUser.role_id) ?? `Role ${apiUser.role_id}`
    return {
      id: String(apiUser.id),
      first_name: apiUser.first_name,
      last_name: apiUser.last_name,
      email: apiUser.email,
      role_id: apiUser.role_id,
      role_name: roleName,
      plant_id: apiUser.plant_id,
      status: apiUser.status,
      created_at: apiUser.created_at,
      modified_at: apiUser.modified_at,
    }
  }

  function toCreatePayload(data: UserFormData): CreateUserApiPayload {
    if (!data.password) {
      throw new Error("Password is required")
    }
    return {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      password: data.password,
      role_id: data.role_id,
      plant_id: data.plant_id,
      status: data.status,
    }
  }

  function toUpdatePayload(data: UserFormData): UpdateUserApiPayload {
    return {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      role_id: data.role_id,
      plant_id: data.plant_id,
      status: data.status,
    }
  }

  const refreshUsers = useCallback(async () => {
    const apiUsers = await UserRoute.getAll()
    setUsers(apiUsers.map(mapApiUser))
  }, [roleById])

  const initialize = useCallback(async () => {
    setIsLoading(true)
    try {
      const roles = await UserRoleRoute.getAll()
      setUserRoles(roles)
      const roleMap = new Map(roles.map((r) => [r.id, r.role]))
      const apiUsers = await UserRoute.getAll()
      setUsers(
        apiUsers.map((u) => {
          return {
            id: String(u.id),
            first_name: u.first_name,
            last_name: u.last_name,
            email: u.email,
            role_id: u.role_id,
            role_name: u.userRole?.role ?? roleMap.get(u.role_id) ?? `Role ${u.role_id}`,
            plant_id: u.plant_id,
            status: u.status,
            created_at: u.created_at,
            modified_at: u.modified_at,
          }
        })
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void initialize()
  }, [initialize])

  function getUserById(id: string): User | undefined {
    return users.find((u) => u.id === id)
  }

  async function fetchUserById(id: string): Promise<User> {
    const apiUser = await UserRoute.getById(id)
    const mapped = mapApiUser(apiUser)
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === mapped.id)
      if (exists) {
        return prev.map((u) => (u.id === mapped.id ? mapped : u))
      }
      return [...prev, mapped]
    })
    return mapped
  }

  async function createUser(data: UserFormData): Promise<User> {
    const created = await UserRoute.create(toCreatePayload(data))
    const mapped = mapApiUser(created)
    setUsers((prev) => [...prev, mapped])
    return mapped
  }

  async function updateUser(id: string, data: UserFormData): Promise<User> {
    const updated = await UserRoute.update(id, toUpdatePayload(data))
    const mapped = mapApiUser(updated)
    setUsers((prev) => prev.map((u) => (u.id === id ? mapped : u)))
    return mapped
  }

  async function toggleStatus(id: string): Promise<void> {
    const user = users.find((u) => u.id === id)
    if (!user) return

    const nextStatus = user.status === "active" ? "inactive" : "active"
    const updated = await UserRoute.update(id, {
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role_id: user.role_id,
      plant_id: user.plant_id,
      status: nextStatus,
    })

    const mapped = mapApiUser(updated)
    setUsers((prev) => prev.map((u) => (u.id === id ? mapped : u)))
  }

  async function deleteUser(id: string): Promise<void> {
    await UserRoute.delete(id)
    setUsers((prev) => prev.filter((u) => u.id !== id))
  }

  return (
    <UserContext.Provider
      value={{
        users,
        userRoles,
        isLoading,
        getUserById,
        fetchUserById,
        createUser,
        updateUser,
        toggleStatus,
        deleteUser,
        refreshUsers,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useUsers(): UserContextValue {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error("useUsers must be used inside <UserProvider>")
  return ctx
}
