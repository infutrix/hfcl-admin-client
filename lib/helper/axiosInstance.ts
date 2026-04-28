import axios from "axios";
import Auth from "../routes/auth.route";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_API_URL,
  withCredentials: true,
});

/**
 * Request interceptor
 */
api.interceptors.request.use((config) => {
  config.headers = config.headers ?? {};
  config.headers["Content-Type"] ??= "application/json";
  return config;
}, Promise.reject);

/**
 * Response interceptor
 */
api.interceptors.response.use(
  (response) => response.data,

  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      error.response?.data?.error === "UNAUTHORIZED" &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        await Auth.refresh();
        return api(originalRequest);
      } catch (refreshError) {
        const currentPath = window.location.pathname + window.location.search;
        if (currentPath.includes("/batches/payment-summary/")) {
          window.location.href = `/login?callbackUrl=${encodeURIComponent(currentPath)}`;
        } else {
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error.response?.data ?? error);
  }
);

export default api;
