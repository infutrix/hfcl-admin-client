import { z } from "zod"

export const vernierSchema = z.object({
  id: z.number(),
  vernier_no: z.string(),
  /** YYYY-MM-DD, or null when not set. */
  calibration_due_date: z.string().nullable(),
  status: z.boolean(),
  created_at: z.string().optional(),
  modified_at: z.string().optional(),
})

export const vernierFormSchema = z.object({
  vernier_no: z.string().trim().min(1, "Vernier serial number is required").max(100, "At most 100 characters"),
  calibration_due_date: z.string().nullable(),
  status: z.boolean(),
})

export type Vernier = z.infer<typeof vernierSchema>
export type VernierFormData = z.infer<typeof vernierFormSchema>
