import api from "../helper/axiosInstance"
import type {
	ApiUser,
	CreateUserApiPayload,
	UpdateUserApiPayload,
} from "../schema/user.schema"

export default class UserRoute {
	static async getAll(): Promise<ApiUser[]> {
		return api.get<ApiUser[]>("/users")
	}

	static async getById(id: number | string): Promise<ApiUser> {
		return api.get<ApiUser>(`/users/${id}`)
	}

	static async create(data: CreateUserApiPayload): Promise<ApiUser> {
		return api.post<ApiUser>("/users", data)
	}

	static async update(id: number | string, data: UpdateUserApiPayload): Promise<ApiUser> {
		return api.patch<ApiUser>(`/users/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/users/${id}`)
	}
}
