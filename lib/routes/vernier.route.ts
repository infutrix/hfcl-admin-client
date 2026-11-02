import api from "../helper/axiosInstance"
import type { Vernier, VernierFormData } from "../schema/vernier.schema"

export default class VernierRoute {
	/** Active and inactive verniers (deleted ones are never returned). */
	static async getAll(): Promise<Vernier[]> {
		return api.get<Vernier[]>("/vernier-nos", { params: { all: true } })
	}

	static async create(data: VernierFormData): Promise<Vernier> {
		return api.post<Vernier>("/vernier-nos", data)
	}

	static async update(id: number | string, data: Partial<VernierFormData>): Promise<Vernier> {
		return api.patch<Vernier>(`/vernier-nos/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/vernier-nos/${id}`)
	}
}
