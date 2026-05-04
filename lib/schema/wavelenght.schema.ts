import { z } from "zod"

const actorSchema = z.object({
	id: z.number(),
})

export const wavelengthConfigBaseSchema = z.object({
	id: z.number(),
	gri: z.union([z.number(), z.string()]),
	min_attenuation: z.union([z.number(), z.string()]),
	max_attenuation: z.union([z.number(), z.string()]),
	unit: z.string(),
})

export const wavelengthConfigSchema = wavelengthConfigBaseSchema.extend({
	cable_wavelength_id: z.number().optional(),
	version: z.number(),
	status: z.boolean(),
	created_at: z.string(),
	updated_at: z.string(),
	created_by: actorSchema.optional(),
	modified_by: actorSchema.optional(),
})

export const wavelengthSchema = z.object({
	id: z.number(),
	value: z.number(),
	unit: z.string(),
	status: z.boolean(),
	created_at: z.string(),
	updated_at: z.string(),
	created_by: actorSchema.optional(),
	modified_by: actorSchema.optional(),
})

export const wavelengthConfigWithWavelengthSchema = wavelengthConfigSchema.extend({
	cable_wavelength: wavelengthSchema.nullable(),
})

export const wavelengthWithConfigsSchema = wavelengthSchema.extend({
	configs: z.array(wavelengthConfigSchema).optional(),
})

export const wavelengthListSchema = z.array(wavelengthSchema)

export const wavelengthConfigUpsertInputSchema = z.object({
	id: z.number(),
	gri: z.number(),
	minAttenuation: z.number(),
	maxAttenuation: z.number(),
	unit: z.string(),
})

export const createWavelengthWithConfigsSchema = z.object({
	wavelength: z.number(),
	wavelength_unit: z.string(),
	configs: z.array(wavelengthConfigUpsertInputSchema),
})

export const updateWavelengthWithConfigsSchema = createWavelengthWithConfigsSchema.partial().refine(
	(data) => data.wavelength !== undefined || data.wavelength_unit !== undefined || data.configs !== undefined,
	{
		message: "At least one field must be provided",
	}
)

export const createWavelengthWithConfigsResponseSchema = z.object({
	wavelength: wavelengthSchema,
	configs: z.array(wavelengthConfigSchema),
})

export const wavelengthConfigListSchema = z.array(wavelengthConfigWithWavelengthSchema)

export type Wavelength = z.infer<typeof wavelengthSchema>
export type WavelengthConfig = z.infer<typeof wavelengthConfigSchema>
export type WavelengthConfigWithWavelength = z.infer<typeof wavelengthConfigWithWavelengthSchema>
export type WavelengthWithConfigs = z.infer<typeof wavelengthWithConfigsSchema>
export type WavelengthList = z.infer<typeof wavelengthListSchema>
export type WavelengthConfigList = z.infer<typeof wavelengthConfigListSchema>
export type WavelengthConfigUpsertInput = z.infer<typeof wavelengthConfigUpsertInputSchema>
export type CreateWavelengthWithConfigsPayload = z.infer<typeof createWavelengthWithConfigsSchema>
export type UpdateWavelengthWithConfigsPayload = z.infer<typeof updateWavelengthWithConfigsSchema>
export type CreateWavelengthWithConfigsResponse = z.infer<typeof createWavelengthWithConfigsResponseSchema>
