import type { Alignment, Font, Worksheet } from "exceljs"

import { addTableSheet, createWorkbook, saveWorkbook, type Cell, type TableSheetOptions } from "./excel"
import type { TestReport } from "./test-report"

const FONT = "Times New Roman"
const BLUE = "FF0000FF"
const RED = "FFFF0000"
const LINE = { style: "thin" as const, color: { argb: "FF000000" } }

interface Style {
  bold?: boolean
  size?: number
  color?: string
  fill?: string
  align?: Alignment["horizontal"]
  border?: boolean
}

type Value = string | number | null

/** Writes `value` into r1:c1 (merging through r2:c2) and styles every cell so borders show on merges. */
function put(ws: Worksheet, r1: number, c1: number, r2: number, c2: number, value: Value, style: Style = {}) {
  if (r1 !== r2 || c1 !== c2) ws.mergeCells(r1, c1, r2, c2)
  ws.getCell(r1, c1).value = value === "" ? null : value
  const font: Partial<Font> = { name: FONT, size: style.size ?? 9, bold: style.bold ?? false }
  if (style.color) font.color = { argb: style.color }
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      const cell = ws.getCell(r, c)
      cell.font = font
      cell.alignment = { horizontal: style.align ?? "left", vertical: "middle", wrapText: true }
      if (style.border !== false) cell.border = { top: LINE, left: LINE, bottom: LINE, right: LINE }
      if (style.fill) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: style.fill } }
    }
  }
}

const label = (ws: Worksheet, r: number, c1: number, c2: number, text: string) => put(ws, r, c1, r, c2, text, { bold: true })
const value = (ws: Worksheet, r: number, c1: number, c2: number, v: Value) => put(ws, r, c1, r, c2, v, { color: BLUE })

/** Column layout: A margin | B Fiber No. | C Tube | D IBR | E Fiber Color | F.. one per wavelength | margin. */
export function writeTestReportSheet(ws: Worksheet, report: TestReport) {
  const B = 2
  const F = 6
  const nmCols = Math.max(3, report.wavelengths.length)
  const L = F + nmCols - 1 // last table column (H for three wavelengths)
  const G = F + 1

  ws.properties.defaultRowHeight = 12.75
  ws.getColumn(1).width = 2
  ws.getColumn(B).width = 9
  ws.getColumn(3).width = 12
  ws.getColumn(4).width = 13
  ws.getColumn(5).width = 13
  for (let c = F; c <= L; c++) ws.getColumn(c).width = 11
  ws.getColumn(L + 1).width = 2

  const title = { bold: true, size: 12, align: "center" as const, border: false }
  put(ws, 1, 1, 1, L + 1, report.company, title)
  put(ws, 2, 1, 2, L + 1, report.formerly, title)
  put(ws, 4, 1, 4, L + 1, report.title, title)
  put(ws, 5, 1, 5, L + 1, report.standard, title)
  label(ws, 7, G, L, report.formatNo)
  label(ws, 8, G, L, report.revNo)

  report.info.forEach((line, i) => {
    const r = 10 + i
    label(ws, r, B, B + 1, line.left[0])
    value(ws, r, B + 2, B + 3, line.left[1])
    if (line.right) {
      label(ws, r, G, G, line.right[0])
      value(ws, r, G + 1, L, line.right[1])
    }
  })

  label(ws, 19, B, B + 1, "Grp Refractive Index")
  label(ws, 20, B, B + 1, "IOR")
  report.wavelengths.forEach((w, i) => {
    put(ws, 19, 4 + i, 19, 4 + i, `${w.nm} nm`, { bold: true, align: "center" })
    put(ws, 20, 4 + i, 20, 4 + i, w.ior, { bold: true, align: "center" })
    if (w.ior !== null) ws.getCell(20, 4 + i).numFmt = "0.000#"
  })

  // Table header (rows 22–24), repeated on every printed page.
  const head = { bold: true, align: "center" as const }
  ;["Fiber No.", "Tube Color", "IBR Coding", "Fiber Color"].forEach((text, i) => put(ws, 22, B + i, 24, B + i, text, head))
  put(ws, 22, F, 22, L, "Attenuation (dB/Km)", head)
  for (let i = 0; i < nmCols; i++) {
    const w = report.wavelengths[i]
    put(ws, 23, F + i, 23, F + i, w ? `${w.nm} nm` : "", head)
    put(ws, 24, F + i, 24, F + i, w?.limit ?? "", head)
  }

  let r = 26
  for (const row of report.rows) {
    put(ws, r, B, r, B, row.fiber, { bold: true, align: "center" })
    put(ws, r, 3, r, 3, row.tube, { bold: true })
    put(ws, r, 4, r, 4, row.coding, { bold: true })
    put(ws, r, 5, r, 5, row.color, { bold: true })
    for (let i = 0; i < nmCols; i++) {
      const reading = row.readings[i]
      const v = reading?.value ?? null
      const out = reading?.status === "out_of_range"
      put(ws, r, F + i, r, F + i, v, { align: "center", color: out ? undefined : BLUE, fill: out ? RED : undefined })
      if (v !== null) ws.getCell(r, F + i).numFmt = "0.000"
    }
    r++
  }

  label(ws, r, B, B, "Remarks")
  value(ws, r, B + 1, L, report.remarks)
  r += 2
  label(ws, r, B, L, "Physical Parameters")
  r++
  for (const [leftLabel, leftValue, rightLabel, rightValue] of report.physical) {
    label(ws, r, B, B + 2, leftLabel)
    value(ws, r, 5, 5, leftValue)
    label(ws, r, F, L - 1, rightLabel)
    value(ws, r, L, L, rightValue)
    r++
  }
  r++
  label(ws, r, B, B, "Tested By")
  value(ws, r, B + 1, L, report.testedBy)
  r++
  label(ws, r, B, B, "Verified By")
  value(ws, r, B + 1, L, report.verifiedBy)

  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: true,
    printTitlesRow: "22:24",
    printArea: `A1:${ws.getColumn(L + 1).letter}${r}`,
    margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
  }
  ws.headerFooter = { oddFooter: "Page &P of &N" }
}

/** The test report sheet, plus any extra table sheets (e.g. the per-fiber detail). */
export async function downloadTestReportExcel(
  report: TestReport,
  filename: string,
  extraSheets: { headers: string[]; rows: Cell[][]; options: TableSheetOptions }[] = []
): Promise<void> {
  const workbook = await createWorkbook()
  writeTestReportSheet(workbook.addWorksheet("otdr_report"), report)
  for (const sheet of extraSheets) addTableSheet(workbook, sheet.headers, sheet.rows, sheet.options)
  await saveWorkbook(workbook, filename)
}
