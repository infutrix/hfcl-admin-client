import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { AppErrorBoundary } from "@/components/providers/app-error-boundary"
import { DashboardShell } from "@/components/dashboard-shell"
import type { LoginResponse } from "@/lib/schema/auth.schema"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const token = cookieStore.get("access_token")?.value
  if (!token) redirect("/login")

  let user: LoginResponse["user"] | null = null
  try {
    const userCookie = cookieStore.get("user")?.value
    if (userCookie) user = JSON.parse(userCookie)
  } catch {
    // ignore malformed cookie
  }

  return (
    <AppErrorBoundary title="The dashboard failed to render.">
      <DashboardShell user={user}>{children}</DashboardShell>
    </AppErrorBoundary>
  )
}
