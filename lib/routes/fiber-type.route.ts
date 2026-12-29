import api from "../helper/axiosInstance"

/** A fiber type from the shared list; batches store its name in `fiber_type`. */
export type FiberType = {
	id: number
	name: string
	/** "Single Mode", "Multi Mode" or "Other" (types added from the QA dashboard or typed by hand). */
	category: string
	sort_order: number
}

export default class FiberTypeRoute {
	/** Grouped by category (Single Mode, Multi Mode, ..., Other), in sheet order. */
	static async getAll(): Promise<FiberType[]> {
		return api.get<FiberType[]>("/fiber-types")
	}
}
