"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { getNavGroups } from "@/lib/navigation"
import type { LoginResponse } from "@/lib/schema/auth.schema"

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: LoginResponse["user"] | null }) {
  const groups = getNavGroups(user?.role_id)

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="gap-3 px-3 pt-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" className="hover:bg-transparent">
              <Link href="/">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card ring-1 ring-sidebar-border">
                  <Image src="/images/logo.png" alt="HFCL" width={22} height={22} />
                </span>
                <span className="grid flex-1 leading-tight">
                  <span className="truncate text-base font-semibold text-foreground">HFCL OTDR</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user?.role_name ?? "Admin console"}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <NavMain key={group.label} items={group.items} label={group.label} />
        ))}
      </SidebarContent>
      <SidebarFooter>{user && <NavUser user={user} />}</SidebarFooter>
    </Sidebar>
  )
}
