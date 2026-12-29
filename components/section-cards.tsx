"use client"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ActivityIcon,
  Building2Icon,
  UsersIcon,
  WavesIcon,
} from "lucide-react"
import Link, { type LinkProps } from "next/link"
import { useDashboardSummary } from "@/lib/hooks/use-dashboard"
import type { SessionStatusParam } from "@/lib/reports/format"
import { cn } from "@/lib/utils"

// Where each card leads. Totals open the unfiltered list; "Active Sessions" opens the
// batch report filtered to in-progress sessions (the same status the count uses).
const PLANTS_HREF: LinkProps["href"] = "/plant-management"
const USERS_HREF: LinkProps["href"] = "/user-management"
const SESSIONS_HREF: LinkProps["href"] = "/reports/batches"
const ACTIVE_SESSIONS_HREF: LinkProps["href"] = {
  pathname: "/reports/batches",
  query: { status: "in_progress" satisfies SessionStatusParam },
}

export type DashboardSummary = {
  totalPlants: number
  totalEmployees: number
  totalSessions: number
  activeSessions: number
}

type SectionCardsProps = {
  summary?: DashboardSummary
}

type SectionCardsSkeletonProps = {
  isPlantOperator: boolean
}

function SectionCardsSkeleton({ isPlantOperator }: SectionCardsSkeletonProps) {
  const skeletonCount = isPlantOperator ? 3 : 4

  return (
    <div
      className={`grid grid-cols-1 gap-4 ${isPlantOperator ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4"}`}
    >
      {Array.from({ length: skeletonCount }).map((_, index) => (
        <Card
          key={`dashboard-card-skeleton-${index}`}
          className="relative overflow-hidden rounded-3xl border shadow-lg"
        >
          <CardHeader className="relative z-10 pb-5">
            <CardDescription>
              <Skeleton className="h-4 w-28" />
            </CardDescription>
            <CardTitle>
              <Skeleton className="h-10 w-20" />
            </CardTitle>
            <CardAction>
              <Skeleton className="h-12 w-12 rounded-lg" />
            </CardAction>
            <Skeleton className="h-3 w-40" />
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

export function SectionCards({ summary }: SectionCardsProps) {
  const { data, isPending, isPlantOperator } = useDashboardSummary()

  if (isPending && !data) {
    return <SectionCardsSkeleton isPlantOperator={isPlantOperator} />
  }

  const resolvedSummary: DashboardSummary = {
    totalEmployees: data?.totalUsers ?? summary?.totalEmployees ?? 0,
    totalPlants: data?.totalPlants ?? summary?.totalPlants ?? 0,
    totalSessions: data?.totalBatchSessions ?? summary?.totalSessions ?? 0,
    activeSessions: data?.totalActiveBatchSessions ?? summary?.activeSessions ?? 0,
  }

  const adminCards = [
    {
      title: "Total Plants",
      href: PLANTS_HREF,
      value: resolvedSummary.totalPlants.toLocaleString(),
      helper: "Across all monitored regions",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#1f346f] via-[#263d80] to-[#3556a7] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#dbe6ff]",
      bubbleClass: "bg-[#b9c9ff]/10",
      icon: Building2Icon,
    },
    {
      title: "Total Employees",
      href: USERS_HREF,
      value: resolvedSummary.totalEmployees.toLocaleString(),
      helper: "Ops, maintenance, and support",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#223a78] via-[#2b448b] to-[#3d5ba8] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#deebff]",
      bubbleClass: "bg-[#c5d4ff]/10",
      icon: UsersIcon,
    },
    {
      title: "Total Sessions",
      href: SESSIONS_HREF,
      value: resolvedSummary.totalSessions.toLocaleString(),
      helper: "Batch runs recorded this cycle",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#1e336a] via-[#2a417f] to-[#36529a] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#d9e5ff]",
      bubbleClass: "bg-[#b1c4ff]/10",
      icon: WavesIcon,
    },
    {
      title: "Active Sessions",
      href: ACTIVE_SESSIONS_HREF,
      value: resolvedSummary.activeSessions.toLocaleString(),
      helper: "Currently running right now",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#253a76] via-[#2f4a93] to-[#4264b2] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#e2ecff]",
      bubbleClass: "bg-[#ccd9ff]/10",
      icon: ActivityIcon,
    },
  ]

  const plantOperatorCards = [
    {
      title: "Total Operators",
      href: USERS_HREF,
      value: (data?.totalOperators ?? resolvedSummary.totalEmployees).toLocaleString(),
      helper: "Operators assigned to this plant",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#1f346f] via-[#263d80] to-[#3556a7] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#dbe6ff]",
      bubbleClass: "bg-[#b9c9ff]/10",
      icon: UsersIcon,
    },
    {
      title: "Total Sessions",
      href: SESSIONS_HREF,
      value: resolvedSummary.totalSessions.toLocaleString(),
      helper: "Batch runs recorded this cycle",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#1e336a] via-[#2a417f] to-[#36529a] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#d9e5ff]",
      bubbleClass: "bg-[#b1c4ff]/10",
      icon: WavesIcon,
    },
    {
      title: "Active Sessions",
      href: ACTIVE_SESSIONS_HREF,
      value: resolvedSummary.activeSessions.toLocaleString(),
      helper: "Currently running right now",
      surfaceClass:
        "border-white/15 bg-gradient-to-br from-[#253a76] via-[#2f4a93] to-[#4264b2] text-white",
      badgeClass: "border-white/25 bg-white/15 text-[#e2ecff]",
      bubbleClass: "bg-[#ccd9ff]/10",
      icon: ActivityIcon,
    },
  ]

  const cards = data?.isPlantOperator ? plantOperatorCards : adminCards

  return (
    <div
      className={`grid grid-cols-1 gap-4 ${data?.isPlantOperator ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4"}`}
    >
      {cards.map((card) => {
        const Icon = card.icon

        return (
          <Link
            key={card.title}
            href={card.href}
            aria-label={`${card.title}: ${card.value}. View details`}
            className="group/card-link rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card
              className={cn(
                "@container/card relative h-full overflow-hidden rounded-xl border shadow-lg transition-[box-shadow,filter] group-hover/card-link:shadow-xl group-hover/card-link:brightness-110",
                card.surfaceClass
              )}
            >
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.18),transparent_35%)]" />
              {/* <div className={`pointer-events-none absolute -bottom-14 -left-8 size-36 rounded-full ${card.bubbleClass}`} />
              <div className={`pointer-events-none absolute -right-6 -top-8 size-24 rounded-full ${card.bubbleClass}`} /> */}
              {/* <div className="pointer-events-none absolute inset-x-6 top-16 h-px bg-white/28" /> */}

              <CardHeader className="relative z-10 py-2">
                <CardDescription className="text-white text-[15px] font-medium">{card.title}</CardDescription>
                <CardTitle className="text-2xl font-medium tabular-nums text-white @[250px]/card:text-4xl">
                  {card.value}
                </CardTitle>
                <CardAction>
                    <Icon className="h-6! w-6! dash-icons" />
                </CardAction>
                <p className="text-xs text-white/75">{card.helper}</p>
              </CardHeader>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}
