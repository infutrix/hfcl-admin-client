import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL!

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

  const cookieStore = await cookies()
  const isProd = process.env.NODE_ENV === "production"

  // HTTP-only cookie — not accessible to JavaScript
  cookieStore.set("access_token", parsed.access_token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
  })

  // Non-httpOnly cookie — readable by client for display (name, email, etc.)
  cookieStore.set("user", JSON.stringify(parsed.user ?? null), {
    httpOnly: false,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24,
  })

  return NextResponse.json(parsed ?? { success: true })
}
