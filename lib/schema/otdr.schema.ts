import { z } from "zod"

export const otdrDeviceSchema = z.object({
  id: z.number(),
  device_name: z.string(),
  device_id: z.string(),
  ip_address: z.string(),
  port: z.number(),
  manufacturer: z.string(),
  model: z.string(),
  serial_number: z.string(),
  plant_id: z.number(),
  /** Next calibration due date (YYYY-MM-DD); admin panel only, not printed on reports. */
  calibration_due_date: z.string().nullable().optional(),
  status: z.boolean(),
  created_at: z.string().optional(),
  modified_at: z.string().optional(),
})

export const otdrFormSchema = z.object({
  device_name: z
    .string()
    .min(1, "Device Name is required")
    .max(100, "Device name must be at most 100 characters"),
  device_id: z
    .string()
    .min(1, "Device ID is required")
    .max(50, "Device ID must be at most 50 characters"),
  ip_address: z
    .string()
    .regex(
      /^(\d{1,3}\.){3}\d{1,3}$/,
      "Must be a valid IPv4 address (e.g. 192.168.1.10)"
    )
    .refine(
      (ip) => ip.split(".").every((seg) => parseInt(seg, 10) <= 255),
      "Each octet must be between 0 and 255"
    ),
  port: z.coerce
    .number({ error: "Port must be a number" })
    .int("Port must be an integer")
    .min(1, "Port must be between 1 and 65535")
    .max(65535, "Port must be between 1 and 65535"),
  manufacturer: z
    .string()
    .min(2, "Manufacturer must be at least 2 characters")
    .max(100),
  model: z
    .string()
    .min(1, "Model is required")
    .max(100),
  serial_number: z
    .string()
    .min(1, "Serial Number is required")
    .max(100),
  plant_id: z.coerce
    .number({ error: "Plant is required" })
    .int("Plant ID must be an integer")
    .min(1, "Please select a plant"),
  /** Empty input clears the date. */
  calibration_due_date: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  status: z.boolean(),
})

export type OtdrDevice = z.infer<typeof otdrDeviceSchema>
export type OtdrFormData = z.infer<typeof otdrFormSchema>
