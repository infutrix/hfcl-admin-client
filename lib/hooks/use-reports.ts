"use client"

import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query"
import ReportsRoute from "@/lib/routes/reports.route"
import { reportKeys } from "@/lib/queries/query-keys"
import type {
  BatchReport,
  BatchReportParams,
  BatchSessionReport,
  EmployeeReport,
  FiberTestHistory,
  LimitSummary,
  LiveStatus,
  ReportFilters,
  ReportRangeParams,
  TestingReport,
} from "@/lib/schema/reports.schema"

const REPORT_STALE_TIME = 60 * 1000
const LIVE_REFRESH_INTERVAL = 10 * 1000

export function useReportFilters(): UseQueryResult<ReportFilters, Error> {
  return useQuery({
    queryKey: reportKeys.filters(),
    queryFn: () => ReportsRoute.getFilters(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useTestingReport(
  params: ReportRangeParams,
  options: { enabled?: boolean } = {}
): UseQueryResult<TestingReport, Error> {
  return useQuery({
    queryKey: reportKeys.testing(params),
    queryFn: () => ReportsRoute.getTesting(params),
    staleTime: REPORT_STALE_TIME,
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  })
}

export function useEmployeeReport(params: ReportRangeParams): UseQueryResult<EmployeeReport, Error> {
  return useQuery({
    queryKey: reportKeys.employees(params),
    queryFn: () => ReportsRoute.getEmployees(params),
    staleTime: REPORT_STALE_TIME,
    placeholderData: keepPreviousData,
  })
}

export function useBatchReport(params: BatchReportParams): UseQueryResult<BatchReport, Error> {
  return useQuery({
    queryKey: reportKeys.batches(params),
    queryFn: () => ReportsRoute.getBatches(params),
    staleTime: REPORT_STALE_TIME,
    placeholderData: keepPreviousData,
  })
}

export function useBatchSessionReport(id?: number | string): UseQueryResult<BatchSessionReport, Error> {
  return useQuery({
    queryKey: reportKeys.batchSession(id ?? ""),
    queryFn: () => ReportsRoute.getBatchSession(id as number | string),
    enabled: id !== undefined && String(id).length > 0,
    staleTime: 30 * 1000,
  })
}

export function useLimitSummary(params: ReportRangeParams): UseQueryResult<LimitSummary, Error> {
  return useQuery({
    queryKey: reportKeys.limitSummary(params),
    queryFn: () => ReportsRoute.getLimitSummary(params),
    staleTime: REPORT_STALE_TIME,
    placeholderData: keepPreviousData,
  })
}

export function useFiberTestHistory(fiberId: number | null): UseQueryResult<FiberTestHistory, Error> {
  return useQuery({
    queryKey: reportKeys.fiberTests(fiberId ?? 0),
    queryFn: () => ReportsRoute.getFiberTests(fiberId as number),
    enabled: fiberId !== null,
    staleTime: 30 * 1000,
  })
}

export function useLiveStatus(plantId: number | undefined, paused: boolean): UseQueryResult<LiveStatus, Error> {
  return useQuery({
    queryKey: reportKeys.live(plantId ?? "all"),
    queryFn: () => ReportsRoute.getLive(plantId),
    refetchInterval: paused ? false : LIVE_REFRESH_INTERVAL,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}
