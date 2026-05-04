"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react"

import type { ApiUser } from "@/lib/schema/user.schema"
import type { UserFormData } from "@/lib/schema/user-dummy.schema"
import { userFormSchema } from "@/lib/schema/user-dummy.schema"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { usePlants } from "@/lib/hooks/use-plants"
import {
  useCreateUser,
  useUpdateUser,
  useUser,
  useUserRoles,
} from "@/lib/hooks/use-users"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

type UserFormState = Omit<UserFormData, "role_id" | "plant_id"> & {
  role_id: string
  plant_id: string
}

type RoleOption = {
  id: string
  role: string
  identifier?: string
}

type PlantOption = {
  id: string
  plant_name: string
}

const EMPTY_FORM: UserFormState = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  role_id: "",
  plant_id: "",
  status: "active",
}

function normalizeNumericString(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return String(value)
  }

  if (typeof value === "string") {
    const parsed = Number(value)
    if (Number.isFinite(parsed) && parsed > 0) {
      return String(parsed)
    }
  }

  return ""
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function normalizeRoleOption(value: unknown): RoleOption | null {
  if (!value || typeof value !== "object") return null

  const role = value as Record<string, unknown>
  const id = normalizeNumericString(role.id ?? role.role_id ?? role.user_role_id)
  if (!id) return null

  const name =
    normalizeText(role.role ?? role.role_name ?? role.name) || `Role ${id}`
  const identifier = normalizeText(role.identifier ?? role.code ?? role.key)

  return {
    id,
    role: name,
    ...(identifier ? { identifier } : {}),
  }
}

function normalizePlantOption(value: unknown): PlantOption | null {
  if (!value || typeof value !== "object") return null

  const plant = value as Record<string, unknown>
  const id = normalizeNumericString(plant.id ?? plant.plant_id)
  if (!id) return null

  const name =
    normalizeText(plant.plant_name ?? plant.name) || `Plant ${id}`

  return {
    id,
    plant_name: name,
  }
}

function getRoleFromApiUser(user: ApiUser | undefined): RoleOption | null {
  if (!user) return null

  const id = normalizeNumericString(user.userRole?.id ?? user.role_id)
  if (!id) return null

  const role = normalizeText(user.userRole?.role) || `Role ${id}`
  const identifier = normalizeText(user.userRole?.identifier)

  return {
    id,
    role,
    ...(identifier ? { identifier } : {}),
  }
}

function getPlantFromApiUser(user: ApiUser | undefined): PlantOption | null {
  if (!user) return null

  const id = normalizeNumericString(user.plant_id)
  if (!id) return null

  return {
    id,
    plant_name: `Plant ${id}`,
  }
}

function isPlantRole(role: { role?: string; identifier?: string } | undefined): boolean {
  if (!role) return false

  const normalizedLabel = role.role?.trim().toLowerCase()
  const normalizedIdentifier = role.identifier?.trim().toLowerCase()

  return (
    normalizedLabel === "plant operator" ||
    normalizedLabel === "plant supervisor" ||
    normalizedIdentifier === "plant_operator" ||
    normalizedIdentifier === "plant_supervisor"
  )
}

/**
 * Handles both Add (/user-management/add) and Edit (/user-management/[id]/edit).
 * Detects mode from the presence of params.id.
 */
export function UserFormPage() {
  const params = useParams<{ id?: string }>()
  const router = useRouter()

  const userId = params?.id
  const isEditing = !!userId

  const {
    data: apiUser,
    isLoading: isUserLoading,
    isError: isUserError,
    error: userError,
  } = useUser(isEditing ? userId : undefined)
  const { data: userRoles = [] } = useUserRoles()
  const { data: plants = [] } = usePlants()

  const createUserMutation = useCreateUser({
    onSuccess: () => {
      router.push("/user-management")
    },
  })

  const updateUserMutation = useUpdateUser({
    onSuccess: (_updated, variables) => {
      router.push(`/user-management/${variables.id}`)
    },
  })

  const [formData, setFormData] = useState<UserFormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof UserFormData, string>>>({})

  const roleOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: RoleOption[] = []

    for (const role of userRoles) {
      const normalized = normalizeRoleOption(role)
      if (!normalized || seen.has(normalized.id)) continue
      seen.add(normalized.id)
      options.push(normalized)
    }

    const currentRole = getRoleFromApiUser(apiUser)
    if (currentRole && !seen.has(currentRole.id)) {
      seen.add(currentRole.id)
      options.unshift(currentRole)
    }

    if (formData.role_id && !seen.has(formData.role_id)) {
      seen.add(formData.role_id)
      options.unshift({
        id: formData.role_id,
        role: currentRole?.role ?? `Role ${formData.role_id}`,
        ...(currentRole?.identifier ? { identifier: currentRole.identifier } : {}),
      })
    }

    return options
  }, [userRoles, apiUser, formData.role_id])

  const plantOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: PlantOption[] = []

    for (const plant of plants) {
      const normalized = normalizePlantOption(plant)
      if (!normalized || seen.has(normalized.id)) continue
      seen.add(normalized.id)
      options.push(normalized)
    }

    const currentPlant = getPlantFromApiUser(apiUser)
    if (currentPlant && !seen.has(currentPlant.id)) {
      seen.add(currentPlant.id)
      options.unshift(currentPlant)
    }

    if (formData.plant_id && !seen.has(formData.plant_id)) {
      seen.add(formData.plant_id)
      options.unshift({
        id: formData.plant_id,
        plant_name: currentPlant?.plant_name ?? `Plant ${formData.plant_id}`,
      })
    }

    return options
  }, [plants, apiUser, formData.plant_id])

  const selectedRole = useMemo(
    () => roleOptions.find((role) => role.id === formData.role_id),
    [roleOptions, formData.role_id]
  )
  const selectedPlant = useMemo(
    () => plantOptions.find((plant) => plant.id === formData.plant_id),
    [plantOptions, formData.plant_id]
  )
  const showPlantField = isPlantRole(selectedRole)

  const selectedRoleLabel =
    selectedRole?.role || (formData.role_id ? `Role ${formData.role_id}` : "")
  const selectedPlantLabel =
    selectedPlant?.plant_name || (formData.plant_id ? `Plant ${formData.plant_id}` : "")

  // Prefill edit form from user details only; role/plant options may load later.
  useEffect(() => {
    if (!isEditing || !apiUser) return

    setFormData({
      first_name: normalizeText(apiUser.first_name),
      last_name: normalizeText(apiUser.last_name),
      email: normalizeText(apiUser.email),
      password: "",
      role_id: normalizeNumericString(apiUser.userRole?.id ?? apiUser.role_id),
      plant_id: normalizeNumericString(apiUser.plant_id),
      status: apiUser.status === "inactive" ? "inactive" : "active",
    })
    setErrors({})
  }, [isEditing, apiUser])

  // Initialize defaults for add mode when options become available.
  useEffect(() => {
    if (isEditing) return

    setFormData((prev) => {
      const nextRoleId = prev.role_id || roleOptions[0]?.id || ""
      const nextPlantId = prev.plant_id || plantOptions[0]?.id || ""

      if (nextRoleId === prev.role_id && nextPlantId === prev.plant_id) {
        return prev
      }

      return {
        ...prev,
        role_id: nextRoleId,
        plant_id: nextPlantId,
      }
    })
  }, [isEditing, roleOptions, plantOptions])

  function handleFieldChange<K extends keyof UserFormState>(field: K, value: UserFormState[K]) {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field as keyof UserFormData]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const roleId = normalizeNumericString(formData.role_id)
    const plantId = normalizeNumericString(formData.plant_id)

    if (!roleId) {
      setErrors((prev) => ({ ...prev, role_id: "Role is required" }))
      return
    }

    if (!isEditing && !formData.password) {
      setErrors((prev) => ({ ...prev, password: "Password is required" }))
      return
    }

    if (showPlantField && !plantId) {
      setErrors((prev) => ({ ...prev, plant_id: "Plant is required" }))
      return
    }

    const result = userFormSchema.safeParse({
      ...formData,
      role_id: roleId,
      plant_id: showPlantField ? plantId : (plantId || "1"),
    })

    if (!result.success) {
      const fieldErrors: Partial<Record<keyof UserFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof UserFormData
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = issue.message
        }
      }
      setErrors(fieldErrors)
      return
    }

    const shouldOmitPlantId = !showPlantField

    if (isEditing && userId) {
      updateUserMutation.mutate({
        id: userId,
        data: {
          first_name: result.data.first_name,
          last_name: result.data.last_name,
          email: result.data.email,
          role_id: result.data.role_id,
          ...(shouldOmitPlantId ? {} : { plant_id: result.data.plant_id }),
          status: result.data.status,
        },
      })
    } else {
      createUserMutation.mutate({
        first_name: result.data.first_name,
        last_name: result.data.last_name,
        email: result.data.email,
        password: result.data.password,
        role_id: result.data.role_id,
        ...(shouldOmitPlantId ? {} : { plant_id: result.data.plant_id }),
        status: result.data.status,
      })
    }
  }

  if (isEditing && isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading user...</p>
      </div>
    )
  }

  if (isEditing && (isUserError || !apiUser)) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isUserError ? getErrorMessage(userError, "User not found.") : "User not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/user-management">Back to User Management</Link>
        </Button>
      </div>
    )
  }

  const isSaving = createUserMutation.isPending || updateUserMutation.isPending

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/user-management" className="hover:text-foreground transition-colors">
          User Management
        </Link>
        {isEditing && !!formData.first_name && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <Link
              href={`/user-management/${userId}`}
              className="hover:text-foreground transition-colors truncate max-w-xs"
            >
              {`${formData.first_name} ${formData.last_name}`}
            </Link>
          </>
        )}
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium">
          {isEditing ? "Edit" : "Add User"}
        </span>
      </nav>

      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => router.back()}
          aria-label="Go back"
        >
          <ArrowLeftIcon />
        </Button>
        <div>
          <h1 className="text-xl font-semibold">
            {isEditing ? "Edit User" : "Add New User"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditing
              ? `Update details for ${formData.first_name} ${formData.last_name}`
              : "Fill in the details to create a new user account."}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border/60 bg-card p-6 space-y-6"
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="first-name">
              First Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="first-name"
              placeholder="e.g. John"
              value={formData.first_name}
              onChange={(e) => handleFieldChange("first_name", e.target.value)}
              aria-invalid={!!errors.first_name}
            />
            {errors.first_name && (
              <p className="text-xs text-destructive">{errors.first_name}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="last-name">
              Last Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="last-name"
              placeholder="e.g. Doe"
              value={formData.last_name}
              onChange={(e) => handleFieldChange("last_name", e.target.value)}
              aria-invalid={!!errors.last_name}
            />
            {errors.last_name && (
              <p className="text-xs text-destructive">{errors.last_name}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">
              Email ID <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. rohan.iyer@hfcl.com"
              value={formData.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              aria-invalid={!!errors.email}
            />
            <p className="text-xs text-muted-foreground">Used as primary login</p>
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">
              Password {!isEditing && <span className="text-destructive">*</span>}
            </Label>
            <Input
              id="password"
              type="password"
              placeholder={isEditing ? "Leave blank to keep existing password" : "Enter password"}
              value={formData.password}
              onChange={(e) => handleFieldChange("password", e.target.value)}
              aria-invalid={!!errors.password}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>
        </div>

        <Separator />

        <div className={`grid ${showPlantField ? "grid-cols-2" : "grid-cols-1"} gap-4`}>
          <div className="space-y-1.5">
            <Label htmlFor="role">
              Role <span className="text-destructive">*</span>
            </Label>
            <Select
              key={`role-${formData.role_id}-${roleOptions.length}`}
              value={formData.role_id || undefined}
              onValueChange={(value) => handleFieldChange("role_id", value)}
            >
              <SelectTrigger id="role" className="w-full" aria-invalid={!!errors.role_id}>
                <SelectValue placeholder="Select a role">
                  {selectedRoleLabel || undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {roleOptions.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.role_id && (
              <p className="text-xs text-destructive">{errors.role_id}</p>
            )}
          </div>

          {showPlantField && (
            <div className="space-y-1.5">
              <Label htmlFor="plant-id">
                Plant <span className="text-destructive">*</span>
              </Label>
              <Select
                key={`plant-${formData.plant_id}-${plantOptions.length}`}
                value={formData.plant_id || undefined}
                onValueChange={(value) => handleFieldChange("plant_id", value)}
              >
                <SelectTrigger id="plant-id" className="w-full" aria-invalid={!!errors.plant_id}>
                  <SelectValue placeholder="Select a plant">
                    {selectedPlantLabel || undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {plantOptions.map((plant) => (
                    <SelectItem key={plant.id} value={plant.id}>
                      {plant.plant_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.plant_id && (
                <p className="text-xs text-destructive">{errors.plant_id}</p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="status">
            Status <span className="text-destructive">*</span>
          </Label>
          <Select
            value={formData.status}
            onValueChange={(value) => handleFieldChange("status", value as UserFormState["status"])}
          >
            <SelectTrigger id="status" className="w-full max-w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={isSaving}>
            {isEditing ? "Save Changes" : "Create User"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={isSaving}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
