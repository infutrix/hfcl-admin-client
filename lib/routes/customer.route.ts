import api from "../helper/axiosInstance"
import type {
	Customer,
	CustomerListItem,
	CreateCustomerPayload,
	UpdateCustomerPayload,
} from "../schema/customer.schema"

export default class CustomerRoute {
	static async getAll(): Promise<CustomerListItem[]> {
		return api.get<CustomerListItem[]>("/customers")
	}

	static async getById(id: number | string): Promise<Customer> {
		return api.get<Customer>(`/customers/${id}`)
	}

	static async create(data: CreateCustomerPayload): Promise<Customer> {
		return api.post<Customer>("/customers", data)
	}

	static async update(id: number | string, data: UpdateCustomerPayload): Promise<Customer> {
		return api.patch<Customer>(`/customers/${id}`, data)
	}

	static async delete(id: number | string): Promise<void> {
		return api.delete<void>(`/customers/${id}`)
	}
}
