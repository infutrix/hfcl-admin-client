import { z } from "zod"

const actorSchema = z.object({
	id: z.number(),
})

export const customerListItemSchema = z.object({
	id: z.number(),
	name: z.string(),
	phone: z.string().nullable(),
	email: z.string().nullable(),
	company_name: z.string().nullable(),
	address: z.string().nullable(),
	status: z.boolean(),
	deleted: z.boolean(),
	created_at: z.string(),
	updated_at: z.string(),
})

export const customerSchema = customerListItemSchema.extend({
	created_by: actorSchema.optional(),
	modified_by: actorSchema.optional(),
})

// Optional text field: a blank value is sent as null so the API clears it and
// the unique email index never sees an empty string.
function optionalText(max: number, label: string) {
	return z
		.string()
		.trim()
		.max(max, `${label} must be at most ${max} characters`)
		.transform((value) => value || null)
}

export const createCustomerSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, "Customer name is required")
		.max(100, "Customer name must be at most 100 characters"),
	phone: optionalText(20, "Phone"),
	email: z
		.string()
		.trim()
		.max(255, "Email must be at most 255 characters")
		.refine((value) => value === "" || z.email().safeParse(value).success, {
			message: "Must be a valid email address",
		})
		.transform((value) => value || null),
	company_name: optionalText(150, "Company name"),
	address: optionalText(255, "Address"),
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
export type CustomerFormValues = z.input<typeof createCustomerSchema>
export type CreateCustomerPayload = z.infer<typeof createCustomerSchema>
export type UpdateCustomerPayload = z.infer<typeof updateCustomerSchema>
