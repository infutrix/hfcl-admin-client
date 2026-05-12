import { z } from "zod"

const batchActorSchema = z.object({
	id: z.number(),
	first_name: z.string(),
	last_name: z.string(),
	email: z.string().email("Must be a valid email address"),
	password: z.string(),
	role_id: z.number(),
	status: z.string(),
	deleted: z.union([z.number(), z.boolean()]),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchPlantSchema = z.object({
	id: z.number(),
	plant_name: z.string(),
	location: z.string(),
	status: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchCableTypeAttributeSchema = z.object({
	attribute_name: z.string(),
	attribute_markings: z.boolean(),
	attribute_color_count: z.number(),
})

const batchCableProfileAttributeSchema = z.object({
	attribute_name: z.string(),
	attribute_colors: z.string().nullable(),
	attribute_markings: z.boolean(),
	attribute_color_count: z.number(),
	attribute_marking_value: z.string().nullable(),
})

const batchCableTypeSchema = z.object({
	id: z.number(),
	name: z.string(),
	attributes: z.array(batchCableTypeAttributeSchema),
	status: z.boolean(),
	deleted: z.boolean(),
	parent_type_id: z.number().nullable(),
	created_at: z.string(),
	updated_at: z.string(),
})

const batchCableProfileSchema = z.object({
	id: z.number(),
	cable_profile_name: z.string(),
	attributes: z.array(batchCableProfileAttributeSchema),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchCustomerSchema = z.object({
	id: z.number(),
	name: z.string(),
	phone: z.string(),
	email: z.string().email("Must be a valid email address"),
	company_name: z.string(),
	address: z.string(),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string(),
	updated_at: z.string(),
})

export const createBatchSchema = z.object({
	plant_id: z.number().int().min(1, "Plant is required"),
	cable_type_id: z.number().int().min(1, "Cable type is required"),
	cable_profile_id: z.number().int().min(1, "Cable profile is required"),
	customer_id: z.number().int().min(1, "Customer is required"),
	batch_name: z
		.string()
		.min(1, "Batch name is required")
		.max(100, "Batch name must be at most 100 characters"),
	batch_code: z
		.string()
		.min(1, "Batch code is required")
		.max(100, "Batch code must be at most 100 characters"),
	drum_number: z
		.string()
		.min(1, "Drum number is required")
		.max(100, "Drum number must be at most 100 characters"),
	fiber_type: z
		.string()
		.min(1, "Fiber type is required")
		.max(100, "Fiber type must be at most 100 characters"),
	status: z.boolean(),
})

export const updateBatchSchema = createBatchSchema.partial().refine(
	(data) =>
		data.plant_id !== undefined ||
		data.cable_type_id !== undefined ||
		data.cable_profile_id !== undefined ||
		data.customer_id !== undefined ||
		data.batch_name !== undefined ||
		data.batch_code !== undefined ||
		data.drum_number !== undefined ||
		data.fiber_type !== undefined ||
		data.status !== undefined,
	{
		message: "At least one field must be provided",
	}
)

export const batchSchema = z.object({
	id: z.number(),
	plant: batchPlantSchema,
	cable_type: batchCableTypeSchema,
	cable_profile: batchCableProfileSchema,
	customer: batchCustomerSchema,
	batch_name: z.string(),
	batch_code: z.string(),
	drum_number: z.string(),
	fiber_type: z.string(),
	status: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
	created_by: batchActorSchema.optional(),
	modified_by: batchActorSchema.optional(),
})

export const batchListItemSchema = batchSchema

export const batchListSchema = z.array(batchListItemSchema)

export type Batch = z.infer<typeof batchSchema>
export type BatchListItem = z.infer<typeof batchListItemSchema>
export type CreateBatchPayload = z.infer<typeof createBatchSchema>
export type UpdateBatchPayload = z.infer<typeof updateBatchSchema>
