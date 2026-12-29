"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import type { LoginResponse } from "@/lib/schema/auth.schema"

interface DashboardShellProps {
  children: React.ReactNode
  user: LoginResponse["user"] | null
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  return (
    <SidebarProvider>
      <AppSidebar user={user} />
      <SidebarInset className="min-w-0">
        <SiteHeader user={user} />
        <div className="@container/main flex flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
