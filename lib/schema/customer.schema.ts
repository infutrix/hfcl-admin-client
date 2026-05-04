import { z } from "zod"

const actorSchema = z.object({
	id: z.number(),
})

export const customerListItemSchema = z.object({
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

export const customerSchema = customerListItemSchema.extend({
	created_by: actorSchema.optional(),
	modified_by: actorSchema.optional(),
})

export const createCustomerSchema = z.object({
	name: z
		.string()
		.min(1, "Customer name is required")
		.max(100, "Customer name must be at most 100 characters"),
	phone: z
		.string()
		.min(1, "Phone is required")
		.max(30, "Phone must be at most 30 characters"),
	email: z
		.string()
		.min(1, "Email is required")
		.email("Must be a valid email address"),
	company_name: z
		.string()
		.min(1, "Company name is required")
		.max(150, "Company name must be at most 150 characters"),
	address: z
		.string()
		.min(1, "Address is required")
		.max(255, "Address must be at most 255 characters"),
	status: z.boolean(),
})

export const updateCustomerSchema = createCustomerSchema.partial().refine(
	(data) =>
		data.name !== undefined ||
		data.phone !== undefined ||
		data.email !== undefined ||
		data.company_name !== undefined ||
		data.address !== undefined ||
		data.status !== undefined,
	{
		message: "At least one field must be provided",
	}
)

export const customerListSchema = z.array(customerListItemSchema)

export type CustomerListItem = z.infer<typeof customerListItemSchema>
export type Customer = z.infer<typeof customerSchema>
export type CreateCustomerPayload = z.infer<typeof createCustomerSchema>
export type UpdateCustomerPayload = z.infer<typeof updateCustomerSchema>
