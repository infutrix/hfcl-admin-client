import axios, { type AxiosRequestConfig } from "axios";

interface TypedApi {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
}

const axiosInstance = axios.create({
  // All requests are proxied through /api/proxy which attaches the Bearer token server-side
  baseURL: "/api/proxy",
  withCredentials: true,
});

/**
 * Request interceptor
 */
axiosInstance.interceptors.request.use((config) => {
  config.headers = config.headers ?? {};
  config.headers["Content-Type"] ??= "application/json";
  return config;
}, Promise.reject);

/**
 * Response interceptor
 */
axiosInstance.interceptors.response.use(
  (response) => response.data,

  async (error) => {
    if (error.response?.status === 401) {
      window.location.href = "/login";
    }
    return Promise.reject(error.response?.data ?? error);
  }
);

const api = axiosInstance as unknown as TypedApi;

export default api;
