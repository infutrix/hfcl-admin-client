import api from "../helper/axiosInstance"
import type {
	UserRole,
	UserRoleCreatePayload,
	UserRoleUpdatePayload,
} from "../schema/user-role.schema"

export default class UserRoleRoute {
	static async getAll(): Promise<UserRole[]> {
		return api.get<UserRole[]>("/user-roles")
	}

	static async getById(id: number | string): Promise<UserRole> {
		return api.get<UserRole>(`/user-roles/${id}`)
	}

	static async create(data: UserRoleCreatePayload): Promise<UserRole> {
		return api.post<UserRole>("/user-roles", data)
	}

	static async update(id: number | string, data: UserRoleUpdatePayload): Promise<UserRole> {
		return api.patch<UserRole>(`/user-roles/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/user-roles/${id}`)
	}
}
