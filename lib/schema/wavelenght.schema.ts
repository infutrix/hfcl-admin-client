import { z } from "zod"

const actorSchema = z.object({
	id: z.number(),
})

export const wavelengthSchema = z.object({
	id: z.number(),
	value: z.number(),
	wavelength_unit: z.string(),
	gri: z.union([z.number(), z.string()]),
	min_attenuation: z.union([z.number(), z.string(), z.null()]),
	max_attenuation: z.union([z.number(), z.string(), z.null()]),
	unit: z.string(),
	version: z.number(),
	status: z.boolean(),
	created_at: z.string(),
	updated_at: z.string(),
	created_by: actorSchema.optional(),
	modified_by: actorSchema.optional(),
})

export const wavelengthListSchema = z.array(wavelengthSchema)

export const createWavelengthSchema = z.object({
	wavelength: z.number(),
	wavelength_unit: z.string(),
	gri: z.number(),
	minAttenuation: z.number(),
	maxAttenuation: z.number(),
	unit: z.string(),
})

export const updateWavelengthSchema = createWavelengthSchema.partial().refine(
	(data) =>
		data.wavelength !== undefined ||
		data.wavelength_unit !== undefined ||
		data.gri !== undefined ||
		data.minAttenuation !== undefined ||
		data.maxAttenuation !== undefined ||
		data.unit !== undefined,
	{
		message: "At least one field must be provided",
	}
)

export const createWavelengthResponseSchema = wavelengthSchema

export type Wavelength = z.infer<typeof wavelengthSchema>
export type WavelengthList = z.infer<typeof wavelengthListSchema>
export type CreateWavelengthPayload = z.infer<typeof createWavelengthSchema>
export type UpdateWavelengthPayload = z.infer<typeof updateWavelengthSchema>
export type CreateWavelengthResponse = z.infer<typeof createWavelengthResponseSchema>

// Backward-compatible aliases used by existing UI code.
export type WavelengthConfig = Wavelength
export type WavelengthConfigWithWavelength = Wavelength
export type WavelengthWithConfigs = Wavelength
export type WavelengthConfigList = WavelengthList
export type CreateWavelengthWithConfigsPayload = CreateWavelengthPayload
export type UpdateWavelengthWithConfigsPayload = UpdateWavelengthPayload
export type CreateWavelengthWithConfigsResponse = CreateWavelengthResponse
