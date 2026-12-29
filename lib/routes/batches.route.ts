import api from "../helper/axiosInstance"
import type {
	Batch,
	BatchListItem,
	UpdateBatchPayload,
} from "../schema/batch.schema"

/** Testers create batches in the QA testing app; the admin panel only lists, changes and deletes them. */
export default class BatchesRoute {
	static async getAll(): Promise<BatchListItem[]> {
		return api.get<BatchListItem[]>("/batches")
	}

	static async getById(id: number | string): Promise<Batch> {
		return api.get<Batch>(`/batches/${id}`)
	}

	static async update(id: number | string, data: UpdateBatchPayload): Promise<Batch> {
		return api.patch<Batch>(`/batches/${id}`, data)
	}

	/** Admin only: frees a batch a tester picked up. */
	static async release(id: number | string): Promise<Batch> {
		return api.post<Batch>(`/batches/${id}/release`)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/batches/${id}`)
	}
}
