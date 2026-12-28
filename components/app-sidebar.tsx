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
  RulerIcon,
  UsersIcon,
  Cable,
  Boxes,
  Layers3,
  Waves,
  ActivityIcon,
  ChartColumnIcon,
  Grid3x3Icon,
  UserCheckIcon,
  GaugeIcon,
  Building2Icon,
  PackageIcon,
} from "lucide-react"
import Image from "next/image"
import type { LoginResponse } from "@/lib/schema/auth.schema"

const ADMIN_ROLE_ID = 4
const PLANT_OPERATOR_ROLE_ID = 3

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
    title: "Vernier Calipers",
    url: "/vernier-management",
    icon: <RulerIcon />,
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
    title: "Batches",
    url: "/batches",
    icon: <PackageIcon />,
  },
  {
    title: "Batch Session",
    url: "/batch-cable",
    icon: <Layers3 />,
  },
]

const navReports = [
  {
    title: "Live Testing Status",
    url: "/reports/live",
    icon: <ActivityIcon />,
  },
  {
    title: "Testing Report",
    url: "/reports/testing",
    icon: <ChartColumnIcon />,
  },
  {
    title: "Batch Report",
    url: "/reports/batches",
    icon: <Grid3x3Icon />,
  },
  {
    title: "Employee Report",
    url: "/reports/employees",
    icon: <UserCheckIcon />,
  },
  {
    title: "Employee Efficiency",
    url: "/reports/efficiency",
    icon: <GaugeIcon />,
  },
]

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: LoginResponse["user"] | null }) {
  const roleId = user?.role_id
  const isAdmin = roleId === ADMIN_ROLE_ID
  const isPlantOperator = roleId === PLANT_OPERATOR_ROLE_ID

  const overviewItems = isAdmin || isPlantOperator ? [...navOverview, ...navReports] : navOverview
  const administrationItems = isPlantOperator
    ? navAdmin.filter((item) => item.url === "/user-management")
    : navAdmin
  const cableManagementItems = isAdmin ? cableAdmin : []
  const sessionManagementItems = isPlantOperator
    ? sessionManagement.filter((item) => item.url === "/batch-cable")
    : sessionManagement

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
        {overviewItems.length > 0 && <NavMain items={overviewItems} label="Overview" />}
        {administrationItems.length > 0 && <NavMain items={administrationItems} label="Administration" />}
        {cableManagementItems.length > 0 && <NavMain items={cableManagementItems} label="Cable Management" />}
        {sessionManagementItems.length > 0 && <NavMain items={sessionManagementItems} label="Session Management" />}
      </SidebarContent>
      <SidebarFooter>
        {user && <NavUser user={user} />}
      </SidebarFooter>
    </Sidebar>
  )
}

