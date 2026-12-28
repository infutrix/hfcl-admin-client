import api from "../helper/axiosInstance"

export type SfgStage = {
	id: number
	name: string
	code: string | null
	sequence: number
	status: boolean
}

export default class SfgStageRoute {
	/** Not deleted, ordered by sequence. */
	static async getAll(): Promise<SfgStage[]> {
		return api.get<SfgStage[]>("/sfg-stages")
	}
}
