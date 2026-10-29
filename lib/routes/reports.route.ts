import { apiClient } from "../helper/apiClient"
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
} from "../schema/reports.schema"

type Query = Record<string, string | number | undefined>

function toQuery(params: object): Query {
  return Object.fromEntries(Object.entries(params)) as Query
}

export default class ReportsRoute {
  static getFilters(): Promise<ReportFilters> {
    return apiClient.get<ReportFilters>("/reports/filters")
  }

  static getTesting(params: ReportRangeParams): Promise<TestingReport> {
    return apiClient.get<TestingReport>("/reports/testing", { query: toQuery(params) })
  }

  static getEmployees(params: ReportRangeParams): Promise<EmployeeReport> {
    return apiClient.get<EmployeeReport>("/reports/employees", { query: toQuery(params) })
  }

  static getBatches(params: BatchReportParams): Promise<BatchReport> {
    return apiClient.get<BatchReport>("/reports/batches", { query: toQuery(params) })
  }

  static getBatchSession(id: number | string): Promise<BatchSessionReport> {
    return apiClient.get<BatchSessionReport>(`/reports/batches/${id}`)
  }

  static getLimitSummary(params: ReportRangeParams): Promise<LimitSummary> {
    return apiClient.get<LimitSummary>("/reports/limit-summary", { query: toQuery(params) })
  }

  static getFiberTests(fiberId: number): Promise<FiberTestHistory> {
    return apiClient.get<FiberTestHistory>(`/reports/fibers/${fiberId}/tests`)
  }

  /** Same-origin URL (through the auth proxy) for an <img> of a test's fiber photo. */
  static testImageUrl(testId: number): string {
    return `/api/proxy/reports/test-events/${testId}/image`
  }

  static getLive(plantId?: number): Promise<LiveStatus> {
    return apiClient.get<LiveStatus>("/reports/live", { query: { plant_id: plantId } })
  }
}
