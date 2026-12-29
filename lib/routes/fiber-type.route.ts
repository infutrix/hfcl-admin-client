import api from "../helper/axiosInstance"

/** A fiber type from the shared list; batches store its name in `fiber_type`. */
export type FiberType = {
	id: number
	name: string
	/** "Single Mode", "Multi Mode" or "Other" (types added from the QA dashboard or typed by hand). */
	category: string
	sort_order: number
	created_at: string
}

/** A fiber type with how many batches are set to it (admin Fiber Types page). */
export type FiberTypeWithUsage = FiberType & { batch_count: number }

export type FiberTypeFormData = { name: string; category: string }

export default class FiberTypeRoute {
	/** Grouped by category (Single Mode, Multi Mode, ..., Other), in sheet order. */
	static async getAll(): Promise<FiberType[]> {
		return api.get<FiberType[]>("/fiber-types")
	}

	static async getAllWithUsage(): Promise<FiberTypeWithUsage[]> {
		return api.get<FiberTypeWithUsage[]>("/fiber-types", { params: { with_usage: true } })
	}

	static async create(data: FiberTypeFormData): Promise<FiberType> {
		return api.post<FiberType>("/fiber-types", data)
	}

	/** Changes the list entry only; batches keep the name they were saved with. */
	static async update(id: number, data: Partial<FiberTypeFormData>): Promise<FiberType> {
		return api.patch<FiberType>(`/fiber-types/${id}`, data)
	}

	static async delete(id: number): Promise<void> {
		return api.delete<void>(`/fiber-types/${id}`)
	}
}
