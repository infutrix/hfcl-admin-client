import api from "../helper/axiosInstance"
import type { BaseBatchFiberTestingData } from "../schema/batch-fiber-testing.schema"
import type { BatchCableProfile, BatchCableProfileListItem } from "../schema/batch-cable.schema"

export default class BatchCableRoute {
	static async getAll(): Promise<BatchCableProfileListItem[]> {
		return api.get<BatchCableProfileListItem[]>("/batch-cable-profiles")
	}

	static async getById(id: number | string): Promise<BatchCableProfile> {
		return api.get<BatchCableProfile>(`/batch-cable-profiles/${id}`)
	}

	static async verify(id: number | string): Promise<BatchCableProfile> {
		return api.post<BatchCableProfile>(`/batch-cable-profiles/${id}/verify`)
	}

	static async unverify(id: number | string): Promise<BatchCableProfile> {
		return api.delete<BatchCableProfile>(`/batch-cable-profiles/${id}/verify`)
	}

	/** Deletes a batch report (soft delete on the API, admin only). */
	static async remove(id: number | string): Promise<void> {
		await api.delete(`/batch-cable-profiles/${id}`)
	}

	static async getSavedFiberTesting(batchCableProfileId: number | string): Promise<BaseBatchFiberTestingData> {
		return api.get<BaseBatchFiberTestingData>(`/batch-fiber-testing/saved/${batchCableProfileId}`)
	}
}
