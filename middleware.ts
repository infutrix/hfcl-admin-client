import { NextRequest, NextResponse } from "next/server"

const PUBLIC_PATHS = ["/login"]
const ADMIN_ROLE_ID = 4
const PLANT_OPERATOR_ROLE_ID = 3
const PLANT_OPERATOR_ALLOWED_PATHS = ["/", "/user-management", "/batch-cable", "/setting", "/reports"]

type SessionUser = {
  role_id?: number
}

function pathMatches(pathname: string, targetPath: string): boolean {
  return pathname === targetPath || pathname.startsWith(`${targetPath}/`)
}

function isPlantOperatorAllowedPath(pathname: string): boolean {
  return PLANT_OPERATOR_ALLOWED_PATHS.some((allowedPath) => pathMatches(pathname, allowedPath))
}

function parseSessionUser(userCookie: string | undefined): SessionUser | null {
  if (!userCookie) return null

  try {
    return JSON.parse(userCookie) as SessionUser
  } catch {
    return null
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = req.cookies.get("access_token")?.value
  const userCookie = req.cookies.get("user")?.value
  const sessionUser = parseSessionUser(userCookie)
  const roleId = sessionUser?.role_id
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

  if (token && !isPublic) {
    if (roleId === ADMIN_ROLE_ID) {
      return NextResponse.next()
    }

    if (roleId === PLANT_OPERATOR_ROLE_ID && !isPlantOperatorAllowedPath(pathname)) {
      const allowedUrl = new URL("/", req.url)
      return NextResponse.redirect(allowedUrl)
    }

    if (roleId !== PLANT_OPERATOR_ROLE_ID) {
      const loginUrl = new URL("/login", req.url)
      if (roleId === 1) {
        loginUrl.searchParams.set("reason", "no-access")
      }
      const res = NextResponse.redirect(loginUrl)
      res.cookies.delete("access_token")
      res.cookies.delete("user")
      return res
    }
  }

  return NextResponse.next()
}

export const config = {
  // Run on all routes except Next.js internals, static files, and API routes
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images).*)"],
}
