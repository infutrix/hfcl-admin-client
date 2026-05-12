import api from "../helper/axiosInstance"
import type {
	CreateWavelengthPayload,
	CreateWavelengthResponse,
	UpdateWavelengthPayload,
	Wavelength,
} from "../schema/wavelenght.schema"

export default class WavelengthRoute {
	static async getAll(): Promise<Wavelength[]> {
		return api.get<Wavelength[]>("/wavelengths")
	}

	static async getById(id: number | string): Promise<Wavelength> {
		return api.get<Wavelength>(`/wavelengths/${id}`)
	}

	static async getAllConfigs(): Promise<Wavelength[]> {
		return api.get<Wavelength[]>("/wavelengths")
	}

	static async createWithConfigs(
		data: CreateWavelengthPayload
	): Promise<CreateWavelengthResponse> {
		return api.post<CreateWavelengthResponse>("/wavelengths", data)
	}

	static async updateWithConfigs(
		id: number | string,
		data: UpdateWavelengthPayload
	): Promise<CreateWavelengthResponse> {
		return api.patch<CreateWavelengthResponse>(`/wavelengths/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/wavelengths/${id}`)
	}
}
