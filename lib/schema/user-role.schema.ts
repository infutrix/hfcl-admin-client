import { z } from "zod"

export const userRoleSchema = z.object({
	id: z.number(),
	role: z
		.string()
		.min(1, "Role is required")
		.max(100, "Role must be at most 100 characters"),
	identifier: z
		.string()
		.min(1, "Identifier is required")
		.max(100, "Identifier must be at most 100 characters"),
	created_at: z.string(),
	modified_at: z.string(),
})

export const userRoleCreateSchema = z.object({
	role: z
		.string()
		.min(1, "Role is required")
		.max(100, "Role must be at most 100 characters"),
	identifier: z
		.string()
		.min(1, "Identifier is required")
		.max(100, "Identifier must be at most 100 characters"),
})

export const userRoleUpdateSchema = userRoleCreateSchema.partial().refine(
	(data) => data.role !== undefined || data.identifier !== undefined,
	{
		message: "At least one field must be provided",
	}
)

export const userRoleListSchema = z.array(userRoleSchema)

export type UserRole = z.infer<typeof userRoleSchema>
export type UserRoleCreatePayload = z.infer<typeof userRoleCreateSchema>
export type UserRoleUpdatePayload = z.infer<typeof userRoleUpdateSchema>
