"use client"

import * as React from "react"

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
import {
  LayoutDashboardIcon,
  FactoryIcon,
  RadioTowerIcon,
  UsersIcon,
  Building2Icon,
  Cable,
  Boxes,
  Layers3,
  Waves,
} from "lucide-react"
import Image from "next/image"
import type { LoginResponse } from "@/lib/schema/auth.schema"

const navOverview = [
  {
    title: "Dashboard",
    url: "/",
    icon: <LayoutDashboardIcon />,
  },
]

const navAdmin = [
  {
    title: "Plants",
    url: "/plant-management",
    icon: <FactoryIcon />,
  },
  {
    title: "OTDR Devices",
    url: "/otdr-management",
    icon: <RadioTowerIcon />,
  },
  {
    title: "Users",
    url: "/user-management",
    icon: <UsersIcon />,
  },
  {
    title: "Customers",
    url: "/customer-management",
    icon: <Building2Icon />,
  },
  // {
  //   title: "Batches",
  //   url: "/batches",
  //   icon: <Layers3 />,
  // },
  // {
  //   title: "Cable Profiles",
  //   url: "/cable-profile-management",
  //   icon: <CableIcon />,
  // },
]

const cableAdmin = [
  {
    title: "Cable Types",
    url: "/cable-types",
    icon: <Boxes />,
  },
  {
    title: "Wavelength",
    url: "/wavelenght-management",
    icon: <Waves />,
  },
  {
    title: "Cable Profile",
    url: "/cable-profile",
    icon: <Cable />,
  },

]

const sessionManagement = [
  {
    title: "Batch Cable",
    url: "/batch-cable",
    icon: <Layers3 />,
  },
]

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: LoginResponse["user"] | null }) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <a href="#">
                <Image
                  src="/images/logo.png"
                  alt="HFCL Logo"
                  width={80}
                  height={80}
                />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navOverview} label="Overview" />
        <NavMain items={navAdmin} label="Administration" />
        <NavMain items={cableAdmin} label="Cable Management" />
        <NavMain items={sessionManagement} label="Session Management" />
      </SidebarContent>
      <SidebarFooter>
        {user && <NavUser user={user} />}
      </SidebarFooter>
    </Sidebar>
  )
}

