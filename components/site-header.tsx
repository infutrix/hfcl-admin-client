"use client"

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { LoginResponse } from "@/lib/schema/auth.schema"
import { useEffect, useMemo, useState } from "react"

interface SiteHeaderProps {
  user: LoginResponse["user"] | null
}

function getIndiaGreeting() {
  const indiaHour = Number(
    new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date())
  )

  if (indiaHour < 12) {
    return "Good Morning"
  }

  if (indiaHour < 17) {
    return "Good Afternoon"
  }

  return "Good Evening"
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const [greeting, setGreeting] = useState("Hello")

  useEffect(() => {
    const updateGreeting = () => {
      setGreeting(getIndiaGreeting())
    }

    updateGreeting()

    const interval = window.setInterval(updateGreeting, 60_000)
    return () => window.clearInterval(interval)
  }, [])

  const userName = useMemo(() => {
    const firstName = user?.first_name?.trim()
    const lastName = user?.last_name?.trim()
    const fullName = [firstName, lastName].filter(Boolean).join(" ")
    return fullName || "there"
  }, [user?.first_name, user?.last_name])

  return (
    <header data-slot="site-header" className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) !py-4">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4 pt-9.5"
        />
        <div className="leading-tight">
          <p className="text-sm font-semibold text-foreground">
            {greeting}, {userName}
          </p>
          <p className="text-xs text-muted-foreground">
            Welcome back, nice to see you again!
          </p>
        </div>
      </div>
    </header>
  )
}
