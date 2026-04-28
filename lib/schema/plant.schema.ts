import { z } from "zod"

export const shiftConfigurationSchema = z.enum(["single", "double", "triple"])

export const plantStatusSchema = z.enum(["active", "inactive"])

export const assignedDeviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
})

export const plantSchema = z.object({
  id: z.string(),
  name: z.string(),
  locationCode: z.string(),
  shiftConfiguration: shiftConfigurationSchema,
  assignedDevices: z.array(assignedDeviceSchema),
  status: plantStatusSchema,
  hasHistoricalRecords: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const plantFormSchema = z.object({
  name: z
    .string()
    .min(2, "Plant name must be at least 2 characters")
    .max(100, "Plant name must be at most 100 characters"),
  locationCode: z
    .string()
    .min(2, "Location code must be at least 2 characters")
    .max(20, "Location code must be at most 20 characters")
    .regex(
      /^[A-Z0-9-]+$/,
      "Location code must contain only uppercase letters, numbers, and hyphens"
    ),
  shiftConfiguration: shiftConfigurationSchema,
  assignedDeviceIds: z
    .array(z.string())
    .min(1, "At least one device must be assigned"),
})

export type ShiftConfiguration = z.infer<typeof shiftConfigurationSchema>
export type PlantStatus = z.infer<typeof plantStatusSchema>
export type AssignedDevice = z.infer<typeof assignedDeviceSchema>
export type Plant = z.infer<typeof plantSchema>
export type PlantFormData = z.infer<typeof plantFormSchema>
