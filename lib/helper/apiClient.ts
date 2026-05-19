export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly payload?: unknown
  ) {
    super(message)
    this.name = "ApiError"
  }
}

type QueryValue = string | number | boolean | null | undefined

interface ApiRequestConfig extends Omit<RequestInit, "body"> {
  query?: Record<string, QueryValue>
  body?: unknown
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  const url = new URL(`/api/proxy${normalizedPath}`, window.location.origin)

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined) {
        url.searchParams.set(key, String(value))
      }
    }
  }

  return `${url.pathname}${url.search}`
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null
  }

  const contentType = response.headers.get("content-type") ?? ""
  if (contentType.includes("application/json")) {
    try {
      return await response.json()
    } catch {
      throw new Error("Malformed JSON received from server")
    }
  }

  const text = await response.text()
  return text || null
}

function getPayloadErrorMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null
  }

  const message = (payload as { message?: unknown }).message
  if (typeof message === "string" && message.trim().length > 0) {
    return message
  }

  const error = (payload as { error?: unknown }).error
  if (typeof error === "string" && error.trim().length > 0) {
    return error
  }

  return null
}

async function request<T>(path: string, config: ApiRequestConfig = {}): Promise<T> {
  const { query, body, headers, ...init } = config

  const requestHeaders = new Headers(headers)
  const isFormData = body instanceof FormData

  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json")
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      ...init,
      headers: requestHeaders,
      credentials: "include",
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError("Network error. Please check your connection and try again.", 0)
  }

  const payload = await parseResponseBody(response)

  if (!response.ok) {
    throw new ApiError(
      getPayloadErrorMessage(payload) ?? `Request failed with status ${response.status}`,
      response.status,
      payload
    )
  }

  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    (payload as { success?: boolean }).success === false
  ) {
    throw new ApiError(getPayloadErrorMessage(payload) ?? "Request failed", response.status, payload)
  }

  if ((payload === null || payload === undefined) && response.status !== 204 && response.status !== 205) {
    throw new ApiError("Empty API response", response.status, payload)
  }

  return payload as T
}

export const apiClient = {
  get: <T>(path: string, config?: Omit<ApiRequestConfig, "method" | "body">) =>
    request<T>(path, { ...config, method: "GET" }),
  post: <T>(path: string, body?: unknown, config?: Omit<ApiRequestConfig, "method" | "body">) =>
    request<T>(path, { ...config, body, method: "POST" }),
  put: <T>(path: string, body?: unknown, config?: Omit<ApiRequestConfig, "method" | "body">) =>
    request<T>(path, { ...config, body, method: "PUT" }),
  patch: <T>(path: string, body?: unknown, config?: Omit<ApiRequestConfig, "method" | "body">) =>
    request<T>(path, { ...config, body, method: "PATCH" }),
  delete: <T>(path: string, config?: Omit<ApiRequestConfig, "method" | "body">) =>
    request<T>(path, { ...config, method: "DELETE" }),
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof ApiError) {
    return error.message
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return fallback
}