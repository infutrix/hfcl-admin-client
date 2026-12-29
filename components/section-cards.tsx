"use client"

import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ActivityIcon, Building2Icon, UsersIcon, WavesIcon, type LucideIcon } from "lucide-react"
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

type KpiCard = {
  title: string
  href: LinkProps["href"]
  value: string
  helper: string
  icon: LucideIcon
}

function gridClass(isPlantOperator: boolean) {
  return cn("grid grid-cols-1 gap-4", isPlantOperator ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4")
}

function SectionCardsSkeleton({ isPlantOperator }: { isPlantOperator: boolean }) {
  return (
    <div className={gridClass(isPlantOperator)}>
      {Array.from({ length: isPlantOperator ? 3 : 4 }).map((_, index) => (
        <Card key={`dashboard-card-skeleton-${index}`}>
          <CardHeader>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-20" />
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

  const sessionCards: KpiCard[] = [
    {
      title: "Total sessions",
      href: SESSIONS_HREF,
      value: resolvedSummary.totalSessions.toLocaleString(),
      helper: "Batch runs recorded this cycle",
      icon: WavesIcon,
    },
    {
      title: "Active sessions",
      href: ACTIVE_SESSIONS_HREF,
      value: resolvedSummary.activeSessions.toLocaleString(),
      helper: "Being tested right now",
      icon: ActivityIcon,
    },
  ]

  const cards: KpiCard[] = data?.isPlantOperator
    ? [
        {
          title: "Total operators",
          href: USERS_HREF,
          value: (data?.totalOperators ?? resolvedSummary.totalEmployees).toLocaleString(),
          helper: "Operators assigned to this plant",
          icon: UsersIcon,
        },
        ...sessionCards,
      ]
    : [
        {
          title: "Total plants",
          href: PLANTS_HREF,
          value: resolvedSummary.totalPlants.toLocaleString(),
          helper: "Across all monitored regions",
          icon: Building2Icon,
        },
        {
          title: "Total employees",
          href: USERS_HREF,
          value: resolvedSummary.totalEmployees.toLocaleString(),
          helper: "Ops, maintenance and support",
          icon: UsersIcon,
        },
        ...sessionCards,
      ]

  return (
    <div className={gridClass(!!data?.isPlantOperator)}>
      {cards.map((card) => (
        <Link
          key={card.title}
          href={card.href}
          aria-label={`${card.title}: ${card.value}. View details`}
          className="group/card-link rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Card className="h-full transition-shadow group-hover/card-link:ring-primary/30">
            <CardHeader>
              <CardDescription>{card.title}</CardDescription>
              <CardTitle className="text-[1.75rem] leading-tight font-semibold tabular-nums">{card.value}</CardTitle>
              <CardAction>
                <card.icon className="size-5 text-muted-foreground" />
              </CardAction>
              <p className="text-xs text-muted-foreground">{card.helper}</p>
            </CardHeader>
          </Card>
        </Link>
      ))}
    </div>
  )
}
