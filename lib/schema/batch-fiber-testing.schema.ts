import { z } from "zod"
import { cableTypeSchema } from "./cable-type.schema"

export const batchFiberTestingHeaderSchema = z.object({
	key: z.string(),
	label: z.string(),
})

export const fiberWavelengthSchema = z.object({
	wavelength_nm: z.string(),
	measured_value: z.string(),
})

export const baseFiberRowSchema = z.object({
	id: z.number(),
	fiber_number: z.number(),
	testing_counter: z.number().int().min(0),
	attribute1_name: z.string(),
	attribute1_value: z.string(),
	attribute2_name: z.string(),
	attribute2_value: z.string(),
	attribute3_name: z.string().optional(),
	attribute3_value: z.string().optional(),
	fiber_wavelengths: z.array(fiberWavelengthSchema),
	status: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

export const baseBatchFiberTestingDataSchema = z.object({
	headers: z.array(batchFiberTestingHeaderSchema),
	rows: z.array(baseFiberRowSchema),
	colorProfile: z.object({
		cable_type: cableTypeSchema,
	}),
})

export type Header = z.infer<typeof batchFiberTestingHeaderSchema>
export type FiberWavelength = z.infer<typeof fiberWavelengthSchema>
export type BaseFiberRow = z.infer<typeof baseFiberRowSchema>
export type BaseBatchFiberTestingData = z.infer<typeof baseBatchFiberTestingDataSchema>
