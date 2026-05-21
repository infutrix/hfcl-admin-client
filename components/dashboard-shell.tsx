"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import type { LoginResponse } from "@/lib/schema/auth.schema"
import { useEffect } from "react"

interface DashboardShellProps {
  children: React.ReactNode
  user: LoginResponse["user"] | null
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  useEffect(() => {
    if (user) {
      console.log("Current logged-in user object:", user)
    }
  }, [user])

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar user={user} variant="inset" />
      <SidebarInset>
        <SiteHeader user={user} />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2 lg:px-6 py-4">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
