import {
  ActivityIcon,
  Boxes,
  Building2Icon,
  Cable,
  ChartColumnIcon,
  FactoryIcon,
  GaugeIcon,
  Grid3x3Icon,
  LayoutDashboardIcon,
  PackageIcon,
  RadioTowerIcon,
  RulerIcon,
  SplineIcon,
  UserCheckIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

/** Pages in the sidebar, the top bar breadcrumb and the page search, filtered by role. */
export type NavItem = { title: string; url: string; icon: LucideIcon }
export type NavGroup = { label: string; items: NavItem[] }

const ADMIN_ROLE_ID = 4
const PLANT_OPERATOR_ROLE_ID = 3

const overview: NavItem[] = [{ title: "Dashboard", url: "/", icon: LayoutDashboardIcon }]

const reports: NavItem[] = [
  { title: "Live Testing Status", url: "/reports/live", icon: ActivityIcon },
  { title: "Testing Report", url: "/reports/testing", icon: ChartColumnIcon },
  { title: "Batch Report", url: "/reports/batches", icon: Grid3x3Icon },
  { title: "Employee Report", url: "/reports/employees", icon: UserCheckIcon },
  { title: "Employee Efficiency", url: "/reports/efficiency", icon: GaugeIcon },
]

const administration: NavItem[] = [
  { title: "Plants", url: "/plant-management", icon: FactoryIcon },
  { title: "OTDR Devices", url: "/otdr-management", icon: RadioTowerIcon },
  { title: "Vernier Calipers", url: "/vernier-management", icon: RulerIcon },
  { title: "Users", url: "/user-management", icon: UsersIcon },
  { title: "Customers", url: "/customer-management", icon: Building2Icon },
]

const cables: NavItem[] = [
  { title: "Cable Types", url: "/cable-types", icon: Boxes },
  { title: "Cable Profile", url: "/cable-profile", icon: Cable },
  { title: "Fiber Types", url: "/fiber-types", icon: SplineIcon },
]

const sessions: NavItem[] = [{ title: "Batches", url: "/batches", icon: PackageIcon }]

export function getNavGroups(roleId: number | undefined): NavGroup[] {
  const isAdmin = roleId === ADMIN_ROLE_ID
  const isPlantOperator = roleId === PLANT_OPERATOR_ROLE_ID

  const groups: NavGroup[] = [
    { label: "Overview", items: overview },
    { label: "Reports", items: isAdmin || isPlantOperator ? reports : [] },
    {
      label: "Administration",
      items: isPlantOperator ? administration.filter((item) => item.url === "/user-management") : administration,
    },
    { label: "Cable Management", items: isAdmin ? cables : [] },
    // Batches are managed by admins only; plant supervisors follow testing through the reports.
    { label: "Session Management", items: isAdmin ? sessions : [] },
  ]
  return groups.filter((group) => group.items.length > 0)
}

export function isNavItemActive(url: string, pathname: string): boolean {
  if (url === "/") return pathname === "/"
  return pathname === url || pathname.startsWith(`${url}/`)
}

export type Crumb = { label: string; href?: string }

const SUB_PAGE_LABELS: Record<string, string> = { add: "Add new", edit: "Edit" }

/** "Administration > Customers > Edit" for the current path. */
export function getBreadcrumbs(groups: NavGroup[], pathname: string): Crumb[] {
  let match: { group: NavGroup; item: NavItem } | null = null
  for (const group of groups) {
    for (const item of group.items) {
      if (isNavItemActive(item.url, pathname) && (!match || item.url.length > match.item.url.length)) {
        match = { group, item }
      }
    }
  }
  if (!match) return [{ label: "Dashboard", href: "/" }]
  if (match.item.url === "/") return [{ label: match.group.label }, { label: match.item.title }]

  const rest = pathname.slice(match.item.url.length).split("/").filter(Boolean)
  const crumbs: Crumb[] = [
    { label: match.group.label },
    { label: match.item.title, href: rest.length ? match.item.url : undefined },
  ]
  if (rest.length) {
    const last = rest[rest.length - 1]
    crumbs.push({ label: SUB_PAGE_LABELS[last] ?? "Details" })
  }
  return crumbs
}
