
import api from "../helper/axiosInstance";
import type { OtdrDevice, OtdrFormData } from "../schema/otdr.schema";

export default class OtdrRoute {
	static async getAll(): Promise<OtdrDevice[]> {
		return api.get<OtdrDevice[]>("/otdr-devices");
	}

	static async getById(id: number | string): Promise<OtdrDevice> {
		return api.get<OtdrDevice>(`/otdr-devices/${id}`);
	}

	static async create(data: OtdrFormData): Promise<OtdrDevice> {
		return api.post<OtdrDevice>("/otdr-devices", data);
	}

	static async update(id: number | string, data: OtdrFormData): Promise<OtdrDevice> {
		return api.patch<OtdrDevice>(`/otdr-devices/${id}` , data);
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/otdr-devices/${id}`);
	}
}
