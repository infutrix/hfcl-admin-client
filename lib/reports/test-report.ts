import type { BatchSessionReport, InspectionResult, ReadingStatus } from "@/lib/schema/reports.schema"

/**
 * HFCL "Final Sheathing Test Report" (format HFCL-2QA-FR-013), built once from a batch session
 * report and rendered both as the Excel download and as the printable page.
 * Layout follows the samples in public/dummy (Post Report *.xls).
 */
export interface TestReport {
  company: string
  formerly: string
  title: string
  standard: string
  formatNo: string
  revNo: string
  /** Header block: label/value on the left, optional label/value on the right. */
  info: { left: [string, string]; right?: [string, string] }[]
  wavelengths: { nm: number; ior: number | null; limit: string }[]
  rows: TestReportRow[]
  remarks: string
  /** [left label, left value, right label, right value] */
  physical: [string, string, string, string][]
  testedBy: string
  verifiedBy: string
}

export interface TestReportRow {
  fiber: number
  tube: string
  coding: string
  color: string
  readings: { value: number | null; status: ReadingStatus }[]
}

const INSPECTION_TEXT: Record<InspectionResult, string> = { OK: "OK", "Not Ok": "NOT OK", "N/A": "NA" }

function inspection(value: InspectionResult | null | undefined): string {
  return value ? INSPECTION_TEXT[value] : ""
}

function measure(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value)
}

/** dd-mm-yyyy, as on the paper report. */
function fmtReportDate(value: string | null | undefined): string {
  if (!value) return ""
  const d = new Date(value)
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || String(value).trim() === "") return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function limitText(min: number | null, max: number | null): string {
  if (min === null && max === null) return ""
  if (min === null) return `<=${max}`
  if (max === null) return `>=${min}`
  return `${min}-${max}`
}

/** "R3" → 3 */
function ribbonIndex(value: string): number | null {
  const n = Number(value.replace(/\D+/g, ""))
  return value && Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Maps the fiber attributes to the report's Tube Color / IBR Coding / Fiber Color columns.
 * Attribute names come from the row generators: IBR = Strand/Ribbon/Fiber,
 * flat ribbon = Ribbon/Fiber, multi tube = Type/Tube/Fiber.
 */
function buildRows(data: BatchSessionReport): TestReportRow[] {
  const labels = data.attribute_labels.map((l) => l.trim().toLowerCase())
  const strandAt = labels.indexOf("strand")
  const tubeAt = strandAt >= 0 ? strandAt : labels.indexOf("tube")
  const ribbonAt = labels.indexOf("ribbon")
  const fiberAt = labels.indexOf("fiber")
  const isIbr = strandAt >= 0
  const known = tubeAt >= 0 || ribbonAt >= 0 || fiberAt >= 0

  let previousTube: string | null = null
  let previousRibbon: string | null = null
  return data.rows.map((r) => {
    const attr = (i: number) => (i >= 0 ? (r.attributes[i] ?? "").trim() : "")
    const tube = attr(tubeAt).toUpperCase()
    const ribbon = attr(ribbonAt)
    const n = ribbonIndex(ribbon)

    // Tube colour is printed once, on the first fiber of each tube; IBR prints the ribbon on every
    // row ("RIBBON 1"), flat ribbon only where a ribbon starts ("RIBBON-01").
    let coding = ""
    if (ribbon) {
      if (isIbr) coding = n ? `RIBBON ${n}` : ribbon.toUpperCase()
      else if (ribbon !== previousRibbon) coding = n ? `RIBBON-${String(n).padStart(2, "0")}` : ribbon.toUpperCase()
    }
    const row: TestReportRow = {
      fiber: r.fiber_number,
      tube: tube && tube !== previousTube ? tube : "",
      coding,
      color: known ? attr(fiberAt).toUpperCase() : r.attributes.filter(Boolean).join(" / ").toUpperCase(),
      readings: r.readings.map((x) => ({ value: x.value, status: x.status })),
    }
    previousTube = tube
    previousRibbon = ribbon
    return row
  })
}

function overallRemark(data: BatchSessionReport): string {
  const s = data.summary
  const verdict =
    s.fail_fibers > 0
      ? `FAILED (${s.fail_fibers} fiber${s.fail_fibers === 1 ? "" : "s"} out of range)`
      : s.pending_fibers > 0
        ? `PENDING (${s.pending_fibers} fiber${s.pending_fibers === 1 ? "" : "s"} not tested)`
        : "PASSED-OK"
  const remark = data.physical_params?.remark?.trim()
  return remark ? `${verdict} - ${remark}` : verdict
}

export function buildTestReport(data: BatchSessionReport): TestReport {
  const { session, physical_params: pp } = data

  const lastTest = data.testers.reduce<string | null>(
    (latest, t) => (t.last_test_at && (!latest || t.last_test_at > latest) ? t.last_test_at : latest),
    null
  )
  const inner = toNumber(pp?.iem)
  const outer = pp?.oem_length_of_sfg_m ?? null
  const physicalLength = inner !== null && outer !== null ? Math.abs(outer - inner) : null
  const opticalLength = session.otdr_length_km !== null ? Math.round(session.otdr_length_km * 1000) : null
  const cableFactor = physicalLength && opticalLength ? (opticalLength / physicalLength).toFixed(3) : ""
  const otdr = [session.otdr_device_name, session.otdr_serial_number].filter(Boolean).join("-")
  const testers = data.testers.map((t) => t.name).filter((n) => n && n !== "Unassigned")

  return {
    company: "HFCL Limited",
    formerly: "(formerly Himachal Futuristic Communications Limited)",
    title: "FINAL SHEATHING TEST REPORT",
    standard: "Testing as per IEC 60793",
    formatNo: "Format No.: HFCL-2QA-FR-013",
    revNo: "Rev. No. : 04/05.02.2026; Classification: RESTRICTED",
    info: [
      { left: ["Date", fmtReportDate(lastTest ?? session.created_at)], right: ["Inner End Mrkg", pp?.iem ?? ""] },
      { left: ["Cable Length Code", session.batch_name], right: ["Outer End Mrkg", measure(outer)] },
      { left: ["Type of Cable", session.cable_profile_name ?? session.cable_type_name ?? ""], right: ["Phy. Length(m)", measure(physicalLength)] },
      { left: ["Bobbin/Drum No.", session.drum_number ?? ""] },
      { left: ["Customer", session.customer_name ?? ""] },
      { left: ["OTDR Serial No.", otdr], right: ["Cable Factor", cableFactor] },
      { left: ["Vernier Serial No.", pp?.vernier_no ?? ""], right: ["Optical Length(m)", measure(opticalLength)] },
      { left: ["Fiber Type", session.fiber_type ?? ""] },
    ],
    wavelengths: data.limits.map((l) => ({ nm: l.wavelength_nm, ior: l.ior, limit: limitText(l.min, l.max) })),
    rows: buildRows(data),
    remarks: overallRemark(data),
    physical: [
      ["Inner Sheath Thickness(mm)", measure(pp?.inner_sheath_mm), "Visual Inspection", inspection(pp?.visual_inspection)],
      ["Outer Sheath Thickness(mm)", measure(pp?.outer_sheath_mm), "WPT", inspection(pp?.wpt)],
      ["Cable Diameter(mm)", measure(pp?.cable_dia_mm), "Drip Test", inspection(pp?.wpt_drip)],
      ["Ribbon Rub Test", inspection(pp?.ribbon_rub_test), "Ribbon Stiffness Test", inspection(pp?.ribbon_stiffness)],
      ["Ribbon Separation", inspection(pp?.ribbon_separation), "Ribbon Print Quality", inspection(pp?.ribbon_print_quality)],
      ["Tube ID/OD(mm)", measure(pp?.tube_id_od_mm), "Easy Removal of Sheath", inspection(pp?.sheath_removal)],
      ["FRP Diameter(mm)", measure(pp?.frp_dia_mm), "Stripability", inspection(pp?.stripability)],
    ],
    testedBy: testers.length ? testers.join(", ") : (session.operator_name ?? ""),
    verifiedBy: session.verified_by_name ?? "",
  }
}

export function testReportFilename(data: BatchSessionReport): string {
  const name = `${data.session.batch_name}_${data.session.drum_number ?? data.session.id}`
  return `test-report_${name.replace(/[\\/:*?"<>|\s]+/g, "-")}`
}
