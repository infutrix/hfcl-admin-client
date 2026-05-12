import { z } from "zod"

const actorSchema = z.object({
	id: z.number(),
})

const cableTypeRefSchema = z.object({
	id: z.number(),
})

export const cableProfileAttributeSchema = z.object({
	attribute_name: z
		.string()
		.min(1, "Attribute name is required")
		.max(100, "Attribute name must be at most 100 characters"),
	attribute_color_count: z.number().int().min(0),
	attribute_colors: z.string().nullable().optional(),
	attribute_markings: z.boolean(),
	attribute_marking_value: z.string().nullable().optional(),
})

export const cableProfileWavelengthConfigSchema = z.object({
	wavelength_id: z.number().int().min(1, "Wavelength is required"),
	wavelength: z.number(),
	gri: z.number(),
	minAttenuation: z.number(),
	maxAttenuation: z.number(),
	unit: z.string().min(1, "Unit is required"),
})

export const cableProfileCreateSchema = z.object({
	cable_profile_name: z
		.string()
		.min(1, "Cable profile name is required")
		.max(100, "Cable profile name must be at most 100 characters"),
	cable_type_id: z.number().int().min(1, "Cable type is required"),
	profile_key_value: z
		.string()
		.min(1, "Profile key value is required")
		.max(100, "Profile key value must be at most 100 characters"),
	wavelength_configs: z.array(cableProfileWavelengthConfigSchema).optional(),
	status: z.boolean(),
})

export const cableProfileUpdateSchema = z
	.object({
		cable_profile_name: z
			.string()
			.min(1, "Cable profile name is required")
			.max(100, "Cable profile name must be at most 100 characters")
			.optional(),
		cable_type_id: z.number().int().min(1, "Cable type is required").optional(),
		profile_key_value: z
			.string()
			.min(1, "Profile key value is required")
			.max(100, "Profile key value must be at most 100 characters")
			.optional(),
		attributes: z.array(cableProfileAttributeSchema).min(1, "At least one attribute is required").optional(),
		wavelength_configs: z.array(cableProfileWavelengthConfigSchema).optional(),
		status: z.boolean().optional(),
	})
	.partial()
	.refine(
		(data) =>
			data.cable_profile_name !== undefined ||
			data.cable_type_id !== undefined ||
			data.profile_key_value !== undefined ||
			data.attributes !== undefined ||
			data.wavelength_configs !== undefined ||
			data.status !== undefined,
		{
			message: "At least one field must be provided",
		}
	)

export const cableProfileSchema = z.object({
	id: z.number(),
	cable_profile_name: z.string(),
	profile_key_value: z.string().optional(),
	cable_type: cableTypeRefSchema.optional(),
	attributes: z.array(cableProfileAttributeSchema),
	wavelength_configs: z.array(cableProfileWavelengthConfigSchema).optional(),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string().optional(),
	modified_at: z.string().optional(),
	created_by: actorSchema.optional(),
	modified_by: actorSchema.optional(),
})

export const cableProfileListItemSchema = cableProfileSchema
	.omit({ created_by: true, modified_by: true, cable_type: true, wavelength_configs: true })
	.extend({
		attributes: z.array(cableProfileAttributeSchema).optional(),
		created_at: z.string(),
		modified_at: z.string(),
	})

export const cableProfileListSchema = z.array(cableProfileListItemSchema)

const cableProfileColorEntryBaseSchema = z.object({
	cable_type: z.string(),
	profile_display_name: z.string(),
	profile_key_value: z.string(),
	fiberCount: z.number().int().min(1),
	totalFibers: z.number().int().min(1),
	fiberColors: z.array(z.string()),
})

const multiTubeColorsSchema = z.object({
	innerLayer: z.array(z.string()),
	outerLayer: z.array(z.string()),
})

export const cableProfileColorSchema = cableProfileColorEntryBaseSchema.extend({
	strandCount: z.number().int().min(1).optional(),
	ribbonCount: z.number().int().min(1).optional(),
	tubeCount: z.number().int().min(1).optional(),
	strandColors: z.array(z.string()).optional(),
	tubeColors: multiTubeColorsSchema.optional(),
})

export const cableProfileColorsResponseSchema = z.object({
	profiles: z.array(cableProfileColorSchema),
})

export type CableProfileAttribute = z.infer<typeof cableProfileAttributeSchema>
export type CableProfileWavelengthConfig = z.infer<typeof cableProfileWavelengthConfigSchema>
export type CableProfileCreatePayload = z.infer<typeof cableProfileCreateSchema>
export type CableProfileUpdatePayload = z.infer<typeof cableProfileUpdateSchema>
export type CableProfile = z.infer<typeof cableProfileSchema>
export type CableProfileListItem = z.infer<typeof cableProfileListItemSchema>
export type CableProfileColor = z.infer<typeof cableProfileColorSchema>
export type CableProfileColorsResponse = z.infer<typeof cableProfileColorsResponseSchema>
