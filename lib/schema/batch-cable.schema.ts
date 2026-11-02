import { z } from "zod"

const batchCableProfilePlantSchema = z
	.object({
		id: z.number(),
		plant_name: z.string(),
		location: z.string().optional(),
		status: z.boolean().optional(),
		created_at: z.string().optional(),
		modified_at: z.string().optional(),
	})
	.nullable()

const batchCableProfileBatchSchema = z.object({
	id: z.number(),
	batch: z.string(),
	drum_number: z.string(),
	fiber_type: z.string(),
	status: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchCableTypeAttributeSchema = z.object({
	attribute_name: z.string(),
	attribute_markings: z.boolean(),
	attribute_color_count: z.number(),
})

const batchCableProfileCableTypeSchema = z.object({
	id: z.number(),
	name: z.string(),
	attributes: z.array(batchCableTypeAttributeSchema),
	status: z.boolean(),
	deleted: z.boolean(),
	parent_type_id: z.number().nullable(),
	created_at: z.string(),
	updated_at: z.string(),
})

const batchCableProfileCableProfileSchema = z.object({
	id: z.number(),
	cable_profile_name: z.string(),
	profile_key_value: z.string(),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchCableProfileOtdrSchema = z.object({
	id: z.number(),
	device_name: z.string(),
	device_id: z.string(),
	ip_address: z.string(),
	port: z.number(),
	manufacturer: z.string(),
	model: z.string(),
	serial_number: z.string(),
	plant_id: z.number(),
	status: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchCableProfileOperatorSchema = z.object({
	id: z.number(),
	first_name: z.string(),
	last_name: z.string(),
	email: z.string().email("Must be a valid email address"),
	password: z.string(),
	role_id: z.number(),
	status: z.string(),
	deleted: z.union([z.boolean(), z.number()]),
	created_at: z.string(),
	modified_at: z.string(),
})

const batchCableProfileVerifierSchema = z.object({
	id: z.number(),
	first_name: z.string(),
	last_name: z.string(),
})

const batchCableProfileCustomerSchema = z.object({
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

const batchCableProfileSfgStageSchema = z.object({
	id: z.number(),
	name: z.string(),
	code: z.string(),
	sequence: z.number(),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string(),
	updated_at: z.string(),
})

export const batchCableProfileSchema = z.object({
	id: z.number(),
	plant: batchCableProfilePlantSchema,
	batch: batchCableProfileBatchSchema,
	batch_name: z.string(),
	cable_type: batchCableProfileCableTypeSchema,
	cable_profile: batchCableProfileCableProfileSchema,
	otdr_device: batchCableProfileOtdrSchema,
	operator: batchCableProfileOperatorSchema,
	customer: batchCableProfileCustomerSchema,
	sfg_stage: batchCableProfileSfgStageSchema,
	/** Admin / plant supervisor who verified the session; null = not verified yet. */
	verified_by: batchCableProfileVerifierSchema.nullable().optional(),
	verified_at: z.string().nullable().optional(),
	drum_number: z.string(),
	fiber_type: z.string(),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string(),
	modified_at: z.string(),
})

export const batchCableProfileListItemSchema = batchCableProfileSchema

export const batchCableProfileListSchema = z.array(batchCableProfileListItemSchema)

export type BatchCableProfile = z.infer<typeof batchCableProfileSchema>
export type BatchCableProfileListItem = z.infer<typeof batchCableProfileListItemSchema>
