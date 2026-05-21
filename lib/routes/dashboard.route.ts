import { apiClient } from "../helper/apiClient"
import {
	adminDashboardSummarySchema,
	plantDashboardSummarySchema,
	type AdminDashboardSummaryApiResponse,
	type PlantDashboardSummaryApiResponse,
} from "../schema/dashboard.schema"

export default class DashboardRoute {
	static async getAdminSummary(): Promise<AdminDashboardSummaryApiResponse> {
		const response = await apiClient.get<AdminDashboardSummaryApiResponse>("/admin-dashboard")
		return adminDashboardSummarySchema.parse(response)
	}

	static async getPlantSummary(): Promise<PlantDashboardSummaryApiResponse> {
		const response = await apiClient.get<PlantDashboardSummaryApiResponse>("/plant-dashboard")
		return plantDashboardSummarySchema.parse(response)
	}
}
