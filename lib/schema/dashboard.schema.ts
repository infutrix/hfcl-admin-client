import { z } from "zod"

export const adminDashboardSummarySchema = z.object({
  total_users: z.number(),
  total_plants: z.number(),
  total_batch_sessions: z.number(),
  total_active_batch_sessions: z.number(),
})

export const plantDashboardSummarySchema = z.object({
  total_operators: z.number(),
  total_batch_sessions: z.number(),
  total_active_batch_sessions: z.number(),
})

export type AdminDashboardSummaryApiResponse = z.infer<typeof adminDashboardSummarySchema>
export type PlantDashboardSummaryApiResponse = z.infer<typeof plantDashboardSummarySchema>
