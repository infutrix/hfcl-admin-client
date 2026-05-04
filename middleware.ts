import { NextRequest, NextResponse } from "next/server"

const PUBLIC_PATHS = ["/login"]

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = req.cookies.get("access_token")?.value
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p))

  // Redirect unauthenticated users to login
  if (!token && !isPublic) {
    const loginUrl = new URL("/login", req.url)
    return NextResponse.redirect(loginUrl)
  }

  // Redirect authenticated users away from login
  if (token && isPublic) {
    const homeUrl = new URL("/", req.url)
    return NextResponse.redirect(homeUrl)
  }

  return NextResponse.next()
}

export const config = {
  // Run on all routes except Next.js internals, static files, and API routes
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images).*)"],
}
