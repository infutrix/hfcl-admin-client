import api from "../helper/axiosInstance"
import type {
	CableType,
	CableTypeCreatePayload,
	CableTypeListItem,
	CableTypeUpdatePayload,
} from "../schema/cable-type.schema"

export default class CableTypeRoute {
	static async getAll(): Promise<CableTypeListItem[]> {
		return api.get<CableTypeListItem[]>("/cable-types")
	}

	static async getById(id: number | string): Promise<CableType> {
		return api.get<CableType>(`/cable-types/${id}`)
	}

	static async create(data: CableTypeCreatePayload): Promise<CableType> {
		return api.post<CableType>("/cable-types", data)
	}

	static async update(id: number | string, data: CableTypeUpdatePayload): Promise<CableType> {
		return api.patch<CableType>(`/cable-types/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/cable-types/${id}`)
	}
}
