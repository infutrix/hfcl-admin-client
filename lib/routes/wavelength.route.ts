import api from "../helper/axiosInstance"
import type {
	CreateWavelengthWithConfigsPayload,
	CreateWavelengthWithConfigsResponse,
	UpdateWavelengthWithConfigsPayload,
	WavelengthConfigWithWavelength,
	Wavelength,
	WavelengthWithConfigs,
} from "../schema/wavelenght.schema"

export default class WavelengthRoute {
	static async getAll(): Promise<Wavelength[]> {
		return api.get<Wavelength[]>("/wavelengths")
	}

	static async getById(id: number | string): Promise<WavelengthWithConfigs> {
		return api.get<WavelengthWithConfigs>(`/wavelengths/${id}`)
	}

	static async getAllConfigs(): Promise<WavelengthConfigWithWavelength[]> {
		return api.get<WavelengthConfigWithWavelength[]>("/wavelengths/wavelength_configs")
	}

	static async createWithConfigs(
		data: CreateWavelengthWithConfigsPayload
	): Promise<CreateWavelengthWithConfigsResponse> {
		return api.post<CreateWavelengthWithConfigsResponse>("/wavelengths/with-configs", data)
	}

	static async updateWithConfigs(
		id: number | string,
		data: UpdateWavelengthWithConfigsPayload
	): Promise<CreateWavelengthWithConfigsResponse> {
		return api.patch<CreateWavelengthWithConfigsResponse>(`/wavelengths/${id}/with-configs`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/wavelengths/${id}`)
	}
}
