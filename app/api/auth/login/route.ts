import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL!
const NO_ACCESS_ROLE_ID = 1

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: "Invalid login request payload." }, { status: 400 })
  }

  let backendRes: Response
  try {
    backendRes = await fetch(`${BACKEND_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  } catch {
    return NextResponse.json(
      { message: "Unable to reach authentication service right now." },
      { status: 502 }
    )
  }

  let data: unknown
  try {
    data = await backendRes.json()
  } catch {
    return NextResponse.json(
      { message: "Malformed response received from authentication service." },
      { status: 502 }
    )
  }

  if (!backendRes.ok) {
    return NextResponse.json(data, { status: backendRes.status })
  }

  const parsed = data as { access_token?: string; user?: unknown } | null

  if (!parsed?.access_token) {
    return NextResponse.json(
      { message: "Authentication response did not include an access token." },
      { status: 502 }
    )
  }

  const roleId =
    typeof parsed.user === "object" &&
    parsed.user !== null &&
    "role_id" in parsed.user &&
    typeof (parsed.user as { role_id?: unknown }).role_id === "number"
      ? (parsed.user as { role_id: number }).role_id
      : null

  const cookieStore = await cookies()
  // Mark cookies Secure only when the dashboard is actually served over HTTPS
  // (directly or behind a proxy). Browsers drop Secure cookies on plain http,
  // which made login silently fail on http://<ip> deployments.
  const protocol =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    req.nextUrl.protocol.replace(":", "")
  const isHttps = protocol === "https"

  if (roleId === NO_ACCESS_ROLE_ID) {
    cookieStore.delete("access_token")
    cookieStore.delete("user")
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 403 }
    )
  }

  // HTTP-only cookie — not accessible to JavaScript
  cookieStore.set("access_token", parsed.access_token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
  })

  // Non-httpOnly cookie — readable by client for display (name, email, etc.)
  cookieStore.set("user", JSON.stringify(parsed.user ?? null), {
    httpOnly: false,
    secure: isHttps,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24,
  })

  return NextResponse.json(parsed ?? { success: true })
}
