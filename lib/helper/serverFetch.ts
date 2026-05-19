import { cookies } from "next/headers"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL!

export async function serverFetch<T>(path: string): Promise<T> {
  const cookieStore = await cookies()
  const token = cookieStore.get("access_token")?.value

  try {
    const res = await fetch(`${BACKEND_URL}/${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    })

    if (!res.ok) {
      throw new Error(`API request failed with status ${res.status}`)
    }

    if (res.status === 204 || res.status === 205) {
      throw new Error("Empty API response")
    }

    try {
      const data = (await res.json()) as T | null
      if (data === null || data === undefined) {
        throw new Error("Empty API response")
      }
      return data
    } catch {
      throw new Error("Malformed JSON received from API")
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }

    throw new Error("Unexpected network error")
  }
}
