import { z } from "zod"

// Who created or last changed the batch. Only the batch detail endpoint loads these.
const actorSchema = z.object({ id: z.number(), first_name: z.string(), last_name: z.string() })

const plantRefSchema = z.object({ id: z.number(), plant_name: z.string() })
const customerRefSchema = z.object({ id: z.number(), name: z.string() })
const sfgStageRefSchema = z.object({ id: z.number(), name: z.string() })
const cableTypeRefSchema = z.object({ id: z.number(), name: z.string() })
const cableProfileRefSchema = z.object({ id: z.number(), cable_profile_name: z.string() })

/**
 * A batch and its testing configuration, preset by an admin. The batch number is also the drum
 * number. Testers pick the batch and only choose the OTDR device and vernier caliper.
 */
export const batchSchema = z.object({
	id: z.number(),
	/** Batch number (also the drum number). */
	batch: z.string(),
	fiber_type: z.string(),
	status: z.boolean(),
	plant: plantRefSchema.nullable(),
	customer: customerRefSchema.nullable(),
	sfg_stage: sfgStageRefSchema.nullable(),
	cable_type: cableTypeRefSchema.nullable(),
	cable_profile: cableProfileRefSchema.nullable(),
	created_at: z.string(),
	modified_at: z.string(),
	created_by: actorSchema.nullable().optional(),
	modified_by: actorSchema.nullable().optional(),
	/** The tester who picked the batch up in the testing app; only they can test it. */
	assigned_to: actorSchema.nullable().optional(),
	assigned_at: z.string().nullable().optional(),
	/** Above 0 tested_fibers means testing has started on the batch. */
	testing: z.object({ session_count: z.number(), tested_fibers: z.number() }).optional(),
})

export const batchListItemSchema = batchSchema
export const batchListSchema = z.array(batchListItemSchema)

const requiredId = (label: string) =>
	z.number({ error: `${label} is required` }).int().min(1, `${label} is required`)

export const createBatchSchema = z.object({
	batch_name: z
		.string()
		.trim()
		.min(1, "Batch number is required")
		.max(150, "Batch number must be at most 150 characters"),
	plant_id: requiredId("Plant"),
	sfg_stage_id: requiredId("SFG stage"),
	cable_type_id: requiredId("Cable type"),
	cable_profile_id: requiredId("Cable profile"),
	fiber_type: z
		.string()
		.trim()
		.min(1, "Fiber type is required")
		.max(100, "Fiber type must be at most 100 characters"),
	customer_id: requiredId("Customer"),
	status: z.boolean(),
})

export const updateBatchSchema = createBatchSchema.partial().extend({
	/** Confirms deleting test results when changing the cable type or profile of a tested batch. */
	reset_test_data: z.boolean().optional(),
})

export type Batch = z.infer<typeof batchSchema>
export type BatchListItem = z.infer<typeof batchListItemSchema>
export type CreateBatchPayload = z.infer<typeof createBatchSchema>
export type UpdateBatchPayload = z.infer<typeof updateBatchSchema>
