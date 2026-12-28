"use client"

import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { sfgStageKeys } from "@/lib/queries/query-keys"
import SfgStageRoute, { type SfgStage } from "@/lib/routes/sfg-stage.route"

export function useSfgStages(): UseQueryResult<SfgStage[], Error> {
  return useQuery({
    queryKey: sfgStageKeys.list(),
    queryFn: async () => {
      const data = await SfgStageRoute.getAll()
      return Array.isArray(data) ? data : []
    },
    staleTime: 5 * 60 * 1000,
  })
}
