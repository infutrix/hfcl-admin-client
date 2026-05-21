import { z } from "zod"

// ─── Login ────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters"),
})

export const loginResponseSchema = z.object({
  access_token: z.string(),
  expires_in: z.string().optional(),
  user: z.object({
    id: z.number(),
    first_name: z.string(),
    last_name: z.string(),
    email: z.string(),
    role_id: z.number(),
    plant_id: z.number().nullable().optional(),
    role_name: z.string().optional(),
    role_identifier: z.string().optional(),
    status: z.string(),
    created_at: z.string(),
    modified_at: z.string(),
  }),
})

export type LoginFormData = z.infer<typeof loginSchema>
export type LoginResponse = z.infer<typeof loginResponseSchema>
