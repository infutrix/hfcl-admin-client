import { z } from "zod"

// API schemas for /users endpoints
export const userApiStatusSchema = z.enum(["active", "inactive"])

export const userApiSchema = z.object({
  id: z.number(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string().email("Must be a valid email address"),
  password: z.string().optional(),
  role_id: z.number(),
  plant_id: z.number(),
  status: userApiStatusSchema,
  deleted: z.union([z.boolean(), z.number()]),
  created_at: z.string(),
  modified_at: z.string(),
  userRole: z
    .object({
      id: z.number(),
      role: z.string(),
      identifier: z.string(),
      created_at: z.string(),
      modified_at: z.string(),
    })
    .optional(),
})

export const createUserApiSchema = z.object({
  first_name: z
    .string()
    .min(1, "First name is required")
    .max(100, "First name must be at most 100 characters"),
  last_name: z
    .string()
    .min(1, "Last name is required")
    .max(100, "Last name must be at most 100 characters"),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Must be a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password must be at most 100 characters"),
  role_id: z.coerce
    .number({ error: "Role is required" })
    .int("Role ID must be an integer")
    .min(1, "Role is required"),
  plant_id: z.coerce
    .number({ error: "Plant is required" })
    .int("Plant ID must be an integer")
    .min(1, "Plant is required")
    .optional(),
  status: userApiStatusSchema,
})

export const updateUserApiSchema = createUserApiSchema
  .omit({ password: true })
  .partial()
  .refine(
    (data) =>
      data.first_name !== undefined ||
      data.last_name !== undefined ||
      data.email !== undefined ||
      data.role_id !== undefined ||
      data.plant_id !== undefined ||
      data.status !== undefined,
    {
      message: "At least one field must be provided",
    }
  )

export const userApiListSchema = z.array(userApiSchema)

export type ApiUser = z.infer<typeof userApiSchema>
export type CreateUserApiPayload = z.infer<typeof createUserApiSchema>
export type UpdateUserApiPayload = z.infer<typeof updateUserApiSchema>
