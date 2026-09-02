import api from "../helper/axiosInstance"
import type {
	CableProfile,
	CableProfileColorsResponse,
	CableProfileCreatePayload,
	CableProfileListItem,
	CableProfileUpdatePayload,
} from "../schema/cable-profile.schema"

export default class CableProfileRoute {
	static async getAll(): Promise<CableProfileListItem[]> {
		return api.get<CableProfileListItem[]>("/cable-profiles")
	}

	static async getById(id: number | string): Promise<CableProfile> {
		const response = await api.get<CableProfile>(`/cable-profiles/${id}`)
		console.log(`[CableProfileRoute.getById] GET /cable-profiles/${id}`, response)
		return response
	}

	static async getProfileColors(): Promise<CableProfileColorsResponse> {
		return api.get<CableProfileColorsResponse>("/cable-profiles/profile-colors")
	}

	static async create(data: CableProfileCreatePayload): Promise<CableProfile> {
		return api.post<CableProfile>("/cable-profiles", data)
	}

	static async update(id: number | string, data: CableProfileUpdatePayload): Promise<CableProfile> {
		return api.patch<CableProfile>(`/cable-profiles/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/cable-profiles/${id}`)
	}
}
