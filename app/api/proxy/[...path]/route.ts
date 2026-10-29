import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL!

type CableTypeAttributeInput =
  | string
  | {
      attribute_name: string
      attribute_color_count?: number
      attribute_markings?: boolean
    }

function normalizeCableTypePayload(
  pathSegments: string[],
  method: string,
  bodyText: string
): string {
  const isCableTypePath = pathSegments[0] === "cable-types"
  const shouldNormalizeMethod = method === "POST" || method === "PUT" || method === "PATCH"

  if (!isCableTypePath || !shouldNormalizeMethod || !bodyText) {
    return bodyText
  }

  try {
    const parsed = JSON.parse(bodyText) as {
      attributes?: CableTypeAttributeInput[]
    }

    if (!Array.isArray(parsed.attributes)) {
      return bodyText
    }

    const normalizedAttributes = parsed.attributes.map((attribute) =>
      typeof attribute === "string" ? { attribute_name: attribute } : attribute
    )

    return JSON.stringify({
      ...parsed,
      attributes: normalizedAttributes,
    })
  } catch {
    return bodyText
  }
}

async function forwardRequest(
  req: NextRequest,
  pathSegments: string[]
): Promise<NextResponse> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("access_token")?.value

    const path = pathSegments.join("/")
    const url = `${BACKEND_URL}/${path}${req.nextUrl.search}`

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }

    const init: RequestInit = {
      method: req.method,
      headers,
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      const body = await req.text()
      if (body) {
        init.body = normalizeCableTypePayload(pathSegments, req.method, body)
      }
    }

    const backendRes = await fetch(url, init)

    // 204 No Content and 205 Reset Content must not include a body
    if (backendRes.status === 204 || backendRes.status === 205) {
      return new NextResponse(null, { status: backendRes.status })
    }

    if (backendRes.status === 401) {
      const res = NextResponse.json({ message: "Unauthorized" }, { status: 401 })
      res.cookies.delete("access_token")
      return res
    }

    const contentType = backendRes.headers.get("Content-Type") ?? "application/json"

    // Images (fiber test photos) must be streamed as-is; decoding them as text corrupts the bytes.
    if (!/json|text/i.test(contentType)) {
      const headers: Record<string, string> = { "Content-Type": contentType }
      const cacheControl = backendRes.headers.get("Cache-Control")
      if (cacheControl) headers["Cache-Control"] = cacheControl
      return new NextResponse(backendRes.body, { status: backendRes.status, headers })
    }

    const responseText = await backendRes.text()

    return new NextResponse(responseText, {
      status: backendRes.status,
      headers: {
        "Content-Type": contentType,
      },
    })
  } catch (error) {
    console.error("Proxy route failure", { pathSegments, method: req.method, error })
    return NextResponse.json(
      { message: "Unable to reach backend service right now." },
      { status: 502 }
    )
  }
}

type RouteContext = { params: Promise<{ path: string[] }> }

export async function GET(req: NextRequest, ctx: RouteContext) {
  const { path } = await ctx.params
  return forwardRequest(req, path)
}

export async function POST(req: NextRequest, ctx: RouteContext) {
  const { path } = await ctx.params
  return forwardRequest(req, path)
}

export async function PUT(req: NextRequest, ctx: RouteContext) {
  const { path } = await ctx.params
  return forwardRequest(req, path)
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const { path } = await ctx.params
  return forwardRequest(req, path)
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const { path } = await ctx.params
  return forwardRequest(req, path)
}
