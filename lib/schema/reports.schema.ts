/** Response shapes of the /reports/* API (hfcl-mai-server-api ReportsController). */

export type ReportGranularity = "hour" | "day" | "week" | "month"

export type ReadingStatus = "in_range" | "out_of_range" | "no_limit" | "not_tested"

/** `null` = fiber has no measured value yet. */
export type FiberResult = "PASS" | "FAIL" | "NO_LIMIT" | null

export type TestEventResult = "PASS" | "FAIL" | "NO_LIMIT" | "NO_READING"

export interface ReportRangeParams {
  from: string
  to: string
  granularity?: ReportGranularity
  plant_id?: number
  operator_id?: number
  cable_profile_id?: number
}

export interface ReportRangeInfo {
  from: string
  to: string
  granularity: ReportGranularity
  days: number
}

export interface ResultCounts {
  tests: number
  pass: number
  fail: number
  no_limit: number
  no_reading: number
  retests: number
  pass_rate: number | null
}

export interface ReportFilters {
  plant_locked: boolean
  plants: { id: number; plant_name: string }[]
  employees: { id: number; name: string; plant_id: number | null; plant_name: string | null }[]
  cable_profiles: { id: number; name: string }[]
}

export interface TestingSummary extends ResultCounts {
  fibers: number
  sessions: number
  employees: number
  active_hours: number
  tests_per_hour: number | null
  first_pass_yield: number | null
  retest_rate: number | null
  first_test_at: string | null
  last_test_at: string | null
}

export interface TestingTrendPoint {
  bucket: string
  tests: number
  fibers: number
  pass: number
  fail: number
  no_limit: number
  no_reading: number
  retests: number
  pass_rate: number | null
}

export interface WavelengthStat {
  wavelength_nm: number
  readings: number
  in_range: number
  out_of_range: number
  no_limit: number
  pass_rate: number | null
  avg_value: number | null
  min_value: number | null
  max_value: number | null
  min_limit: number | null
  max_limit: number | null
}

export interface TestingReport {
  range: ReportRangeInfo
  summary: TestingSummary & { sessions_completed: number }
  previous: TestingSummary
  trend: TestingTrendPoint[]
  by_wavelength: WavelengthStat[]
  by_plant: (ResultCounts & { plant_id: number | null; plant_name: string; employees: number; sessions: number })[]
  by_cable_profile: (ResultCounts & { cable_profile_id: number | null; cable_profile_name: string; sessions: number })[]
  by_hour_of_day: { hour: number; tests: number; fail: number }[]
}

export interface EmployeeStat extends ResultCounts {
  user_id: number | null
  name: string
  email: string | null
  plant_name: string | null
  fibers: number
  sessions: number
  active_days: number
  active_hours: number
  working_minutes: number
  tests_per_hour: number
  avg_cycle_seconds: number | null
  first_pass_yield: number | null
  retest_rate: number
  first_test_at: string | null
  last_test_at: string | null
  efficiency_score: number
  efficiency_rank: number
}

export interface EmployeeReport {
  range: ReportRangeInfo
  team: {
    employees: number
    tests: number
    pass: number
    fail: number
    retests: number
    pass_rate: number | null
    retest_rate: number | null
    avg_tests_per_hour: number | null
    best_tests_per_hour: number | null
    avg_cycle_seconds: number | null
    avg_efficiency_score: number | null
  }
  employees: EmployeeStat[]
  trend_series: { key: string; user_id: number | null; name: string }[]
  trend: ({ bucket: string } & Record<string, number | string>)[]
}

export interface SessionStats {
  total_fibers: number
  tested_fibers: number
  pending_fibers: number
  pass_fibers: number
  fail_fibers: number
  no_limit_fibers: number
  retested_fibers: number
  out_of_range_readings: number
  progress_pct: number
  pass_rate: number | null
  failing_wavelengths: { wavelength_nm: number; fibers: number }[]
}

export interface SessionInfo {
  id: number
  batch_name: string
  batch: string | null
  drum_number: string | null
  fiber_type: string | null
  /** 0 = pending, 1 = in-progress, 2 = completed */
  status: number
  created_at: string | null
  modified_at: string | null
  cable_profile_id?: number | null
  cable_profile_name: string | null
  cable_type_name: string | null
  customer_name: string | null
  plant_name: string | null
  sfg_stage_name: string | null
  operator_name: string | null
  otdr_device_name: string | null
  /** Admin / plant supervisor who verified the session; null = not verified yet. */
  verified_by_name: string | null
  verified_at: string | null
}

export interface BatchReportParams {
  from?: string
  to?: string
  plant_id?: number
  search?: string
  status?: number
  page?: number
  page_size?: number
}

export interface BatchReport {
  page: number
  page_size: number
  total: number
  status_counts: { pending: number; in_progress: number; completed: number }
  items: (SessionInfo & { stats: SessionStats; tests: number; last_test_at: string | null })[]
}

/** batch_physical_params inspection result. */
export type InspectionResult = "OK" | "Not Ok" | "N/A"

export interface BatchPhysicalParams {
  vernier_no: string | null
  /** Inner end marking. */
  iem: string | null
  /** Outer end marking (length of the SFG in metres). */
  oem_length_of_sfg_m: number | null
  inner_sheath_mm: number | null
  outer_sheath_mm: number | null
  cable_dia_mm: number | null
  tube_id_od_mm: number | null
  frp_dia_mm: number | null
  visual_inspection: InspectionResult | null
  wpt: InspectionResult | null
  wpt_drip: InspectionResult | null
  sheath_removal: InspectionResult | null
  stripability: InspectionResult | null
  ribbon_rub_test: InspectionResult | null
  ribbon_stiffness: InspectionResult | null
  ribbon_separation: InspectionResult | null
  ribbon_print_quality: InspectionResult | null
  remark: string | null
  status: "PASS" | "PENDING"
}

export interface BatchSessionReport {
  session: SessionInfo & { otdr_length_km: number | null; otdr_serial_number: string | null }
  /** `null` until the physical parameters have been recorded for this session. */
  physical_params: BatchPhysicalParams | null
  /** `ior` = index of refraction the OTDR uses at that wavelength. */
  limits: { wavelength_nm: number; min: number | null; max: number | null; unit: string; ior: number | null }[]
  attribute_labels: string[]
  summary: SessionStats
  by_wavelength: {
    wavelength_nm: number
    tested: number
    in_range: number
    out_of_range: number
    no_limit: number
    pass_rate: number | null
    avg_value: number | null
    min_value: number | null
    max_value: number | null
  }[]
  testers: (ResultCounts & {
    user_id: number | null
    name: string
    first_test_at: string | null
    last_test_at: string | null
  })[]
  rows: {
    id: number
    fiber_number: number
    attributes: string[]
    testing_counter: number
    last_tested_at: string | null
    result: FiberResult
    readings: { wavelength_nm: number; value: number | null; status: ReadingStatus }[]
  }[]
}

export interface LimitCounts {
  readings: number
  in_range: number
  out_of_range: number
  no_limit: number
}

/** GET /reports/limit-summary: every wavelength reading of every test in the range, retests included. */
export interface LimitSummary {
  range: { from: string; to: string }
  totals: LimitCounts & { runs: number; runs_with_out_of_range: number }
  by_wavelength: (LimitCounts & {
    wavelength_nm: number
    above_max: number
    below_min: number
    pass_rate: number | null
    /** Spread of the limits applied across profiles; low === high when every profile uses the same limit. */
    min_limit_low: number | null
    min_limit_high: number | null
    max_limit_low: number | null
    max_limit_high: number | null
  })[]
  /** Up to 10 cable runs (batch sessions), most out-of-range readings first. */
  runs: (SessionInfo &
    LimitCounts & {
      last_test_at: string | null
      by_wavelength: (LimitCounts & { wavelength_nm: number })[]
    })[]
}

/** GET /reports/fibers/:id/tests: one fiber's test log, newest first. */
export interface FiberTestHistory {
  fiber: {
    id: number
    fiber_number: number
    batch_cable_profile_id: number | null
    attributes: { name: string; value: string }[]
  }
  tests: {
    id: number
    attempt: number
    result: TestEventResult
    tested_at: string
    tested_by: string
    wavelengths_tested: number
    wavelengths_out_of_range: number
    is_backfilled: boolean
    has_image: boolean
    /** Raw AI prediction as sent by the testing app (shape depends on the cable type). */
    ai_response: unknown
    readings: { wavelength_nm: number; value: number | null; min: number | null; max: number | null; in_range: boolean | null }[]
  }[]
}

export type LiveSessionState = "live" | "idle" | "stalled"

export interface LiveStatus {
  generated_at: string
  kpis: {
    tests_today: number
    pass_today: number
    fail_today: number
    pass_rate_today: number | null
    tests_last_hour: number
    tests_last_15m: number
    active_testers: number
    testers_today: number
    live_sessions: number
    sessions_in_progress: number
  }
  per_minute: { minute: string; tests: number; fail: number }[]
  sessions: (SessionInfo & {
    state: LiveSessionState
    last_test_at: string | null
    tests_last_hour: number
    tests_today: number
    stats: SessionStats
  })[]
  testers: {
    user_id: number | null
    name: string
    tests: number
    fail: number
    sessions: number
    last_test_at: string | null
  }[]
  recent: {
    id: number
    fiber_number: number
    result: TestEventResult
    attempt: number
    wavelengths_out_of_range: number
    tested_at: string
    batch_cable_profile_id: number | null
    batch_name: string | null
    drum_number: string | null
    tested_by: string
  }[]
}
