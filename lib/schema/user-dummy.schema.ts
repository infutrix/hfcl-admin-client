import { z } from "zod"

export const userStatusSchema = z.enum(["active", "inactive"])

export const userSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  role_id: z.number(),
  role_name: z.string(),
  plant_id: z.number(),
  status: userStatusSchema,
  created_at: z.string(),
  modified_at: z.string(),
})

export const userFormSchema = z.object({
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
    .max(100, "Password must be at most 100 characters")
    .or(z.literal("")),
  role_id: z.coerce
    .number({ error: "Role is required" })
    .int("Role ID must be an integer")
    .min(1, "Role is required"),
  plant_id: z.coerce
    .number({ error: "Plant is required" })
    .int("Plant ID must be an integer")
    .min(1, "Plant is required"),
  status: userStatusSchema,
})

export type User = z.infer<typeof userSchema>
export type UserFormData = z.infer<typeof userFormSchema>
export type UserStatus = z.infer<typeof userStatusSchema>
