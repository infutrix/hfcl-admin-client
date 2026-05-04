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
	attributes: z.array(cableProfileAttributeSchema).min(1, "At least one attribute is required"),
	wavelength_configs: z.array(cableProfileWavelengthConfigSchema).optional(),
	status: z.boolean(),
})

export const cableProfileUpdateSchema = cableProfileCreateSchema
	.partial()
	.refine(
		(data) =>
			data.cable_profile_name !== undefined ||
			data.cable_type_id !== undefined ||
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
		created_at: z.string(),
		modified_at: z.string(),
	})

export const cableProfileListSchema = z.array(cableProfileListItemSchema)

export type CableProfileAttribute = z.infer<typeof cableProfileAttributeSchema>
export type CableProfileWavelengthConfig = z.infer<typeof cableProfileWavelengthConfigSchema>
export type CableProfileCreatePayload = z.infer<typeof cableProfileCreateSchema>
export type CableProfileUpdatePayload = z.infer<typeof cableProfileUpdateSchema>
export type CableProfile = z.infer<typeof cableProfileSchema>
export type CableProfileListItem = z.infer<typeof cableProfileListItemSchema>
