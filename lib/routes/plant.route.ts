import { apiClient } from "../helper/apiClient"
import type { Plant } from "../schema/plant.schema"
import type { PlantFormData } from "../schema/plant.schema"

export default class PlantRoute {
  static async getAll(): Promise<Plant[]> {
    return apiClient.get<Plant[]>("/plants")
  }

  static async getById(id: number): Promise<Plant> {
    return apiClient.get<Plant>(`/plants/${id}`)
  }

  static async create(data: PlantFormData): Promise<Plant> {
    return apiClient.post<Plant>("/plants", data)
  }

  static async update(id: number, data: PlantFormData): Promise<Plant> {
    return apiClient.patch<Plant>(`/plants/${id}`, data)
  }

  static async delete(id: number): Promise<void> {
    return apiClient.delete<void>(`/plants/${id}`)
  }
}
