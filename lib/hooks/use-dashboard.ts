"use client"

import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import DashboardRoute from "@/lib/routes/dashboard.route"
import { dashboardKeys } from "@/lib/queries/query-keys"

const PLANT_OPERATOR_ROLE_ID = 3

type DashboardSummaryData = {
  isPlantOperator: boolean
  totalUsers: number
  totalOperators: number
  totalPlants: number
  totalBatchSessions: number
  totalActiveBatchSessions: number
}

const DASHBOARD_SUMMARY_STALE_TIME = 60 * 1000

type UseDashboardSummaryResult = UseQueryResult<DashboardSummaryData, Error> & {
  isPlantOperator: boolean
}

function getRoleIdFromCookie(): number | null {
  if (typeof document === "undefined") {
    return null
  }

  const userCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("user="))

  if (!userCookie) {
    return null
  }

  const encodedValue = userCookie.slice("user=".length)

  try {
    const parsedUser = JSON.parse(decodeURIComponent(encodedValue)) as {
      role_id?: unknown
    }
    return typeof parsedUser.role_id === "number" ? parsedUser.role_id : null
  } catch {
    return null
  }
}

export function useDashboardSummary(): UseDashboardSummaryResult {
  const roleId = getRoleIdFromCookie()
  const isPlantOperator = roleId === PLANT_OPERATOR_ROLE_ID

  const query = useQuery({
    queryKey: dashboardKeys.summary(roleId ?? "unknown"),
    queryFn: async () => {
      if (isPlantOperator) {
        const data = await DashboardRoute.getPlantSummary()
        return {
          isPlantOperator: true,
          totalUsers: 0,
          totalOperators: data.total_operators,
          totalPlants: 0,
          totalBatchSessions: data.total_batch_sessions,
          totalActiveBatchSessions: data.total_active_batch_sessions,
        }
      }

      const data = await DashboardRoute.getAdminSummary()
      return {
        isPlantOperator: false,
        totalUsers: data.total_users,
        totalOperators: data.total_users,
        totalPlants: data.total_plants,
        totalBatchSessions: data.total_batch_sessions,
        totalActiveBatchSessions: data.total_active_batch_sessions,
      }
    },
    staleTime: DASHBOARD_SUMMARY_STALE_TIME,
  })

  return {
    ...query,
    isPlantOperator,
  }
}
