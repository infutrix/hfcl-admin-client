"use client"

import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { fiberTypeKeys } from "@/lib/queries/query-keys"
import FiberTypeRoute, { type FiberType } from "@/lib/routes/fiber-type.route"

export function useFiberTypes(): UseQueryResult<FiberType[], Error> {
  return useQuery({
    queryKey: fiberTypeKeys.list(),
    queryFn: async () => {
      const data = await FiberTypeRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: 5 * 60 * 1000,
  })
}
