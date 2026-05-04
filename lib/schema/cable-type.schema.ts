import { z } from "zod"

export const cableTypeSubTypeInputSchema = z.object({
	name: z
		.string()
		.min(1, "Sub type name is required")
		.max(100, "Sub type name must be at most 100 characters"),
})

export const cableTypeAttributeInputSchema = z.object({
	attribute_name: z
		.string()
		.min(1, "Attribute name is required")
		.max(100, "Attribute name must be at most 100 characters"),
	attribute_color_count: z.number().int().min(0),
	attribute_markings: z.boolean(),
})

const cableTypeAttributesInputSchema = z.array(
	z.union([
		z.string().min(1, "Attribute cannot be empty"),
		cableTypeAttributeInputSchema,
	])
)

export const cableTypeCreateSchema = z.object({
	name: z
		.string()
		.min(1, "Cable type name is required")
		.max(100, "Cable type name must be at most 100 characters"),
	attributes: cableTypeAttributesInputSchema.optional(),
	status: z.boolean(),
	parent_type_id: z.number().optional(),
	sub_type: z.array(cableTypeSubTypeInputSchema).optional(),
})

export const cableTypeUpdateSchema = cableTypeCreateSchema
	.omit({ sub_type: true })
	.partial()
	.extend({
		parent_type_id: z.number().nullable().optional(),
		sub_type: z.array(cableTypeSubTypeInputSchema).optional(),
	})
	.refine(
		(data) =>
			data.name !== undefined ||
			data.attributes !== undefined ||
			data.status !== undefined ||
			data.parent_type_id !== undefined ||
			data.sub_type !== undefined,
		{
			message: "At least one field must be provided",
		}
	)

export const cableTypeListItemSchema = z.object({
	id: z.number(),
	name: z.string(),
	attributes: z.array(z.string()).nullable(),
	status: z.boolean(),
})

export const cableTypeChildSchema = z.object({
	id: z.number(),
	name: z.string(),
	attributes: z.array(z.string()).nullable(),
	status: z.boolean(),
	deleted: z.boolean(),
	parent_type_id: z.number().nullable(),
	created_at: z.string(),
	updated_at: z.string(),
})

export const cableTypeSchema = z.object({
	id: z.number(),
	name: z.string(),
	attributes: z.array(z.string()).nullable(),
	status: z.boolean(),
	deleted: z.boolean(),
	parent_type_id: z.number().nullable(),
	parent: cableTypeChildSchema.nullable(),
	children: z.array(cableTypeChildSchema),
	created_at: z.string(),
	updated_at: z.string(),
})

export const cableTypeListSchema = z.array(cableTypeListItemSchema)

export type CableTypeSubTypeInput = z.infer<typeof cableTypeSubTypeInputSchema>
export type CableTypeCreatePayload = z.infer<typeof cableTypeCreateSchema>
export type CableTypeUpdatePayload = z.infer<typeof cableTypeUpdateSchema>
export type CableTypeListItem = z.infer<typeof cableTypeListItemSchema>
export type CableTypeChild = z.infer<typeof cableTypeChildSchema>
export type CableType = z.infer<typeof cableTypeSchema>
