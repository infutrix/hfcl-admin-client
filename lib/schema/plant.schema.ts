import { z } from "zod"

export const plantSchema = z.object({
  id: z.number(),
  plant_name: z.string(),
  location: z.string(),
  status: z.boolean(),
  created_at: z.string(),
  created_by: z.number(),
  modified_at: z.string(),
  modified_by: z.number(),
})

export const plantFormSchema = z.object({
  plant_name: z
    .string()
    .min(1, "Plant Name is required")
    .max(100, "Plant Name must be at most 100 characters"),
  location: z
    .string()
    .min(1, "Location is required")
    .max(100, "Location must be at most 100 characters"),
})

export type Plant = z.infer<typeof plantSchema>
export type PlantFormData = z.infer<typeof plantFormSchema>
