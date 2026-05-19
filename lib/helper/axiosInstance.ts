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

function getPayloadMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const message = (payload as { message?: unknown }).message;
  if (typeof message === "string" && message.trim().length > 0) {
    return message;
  }

  const error = (payload as { error?: unknown }).error;
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }

  return null;
}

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
  (response) => {
    if (response.status === 204 || response.status === 205) {
      return null;
    }

    if (response.data === undefined || response.data === null) {
      throw new Error("Empty API response");
    }

    return response.data;
  },

  async (error) => {
    const status = error?.response?.status ?? 0;
    const payload = error?.response?.data;

    if (status === 401 && typeof window !== "undefined") {
      window.location.href = "/login";
    }

    const message =
      getPayloadMessage(payload) ??
      (status === 0
        ? "Network error. Please check your connection and try again."
        : `Request failed with status ${status}`);

    const normalizedError = new Error(message) as Error & {
      status?: number;
      payload?: unknown;
    };
    normalizedError.status = status;
    normalizedError.payload = payload;

    return Promise.reject(normalizedError);
  }
);

const api = axiosInstance as unknown as TypedApi;

export default api;
