import type { Workbook } from "exceljs"

export type Cell = string | number | boolean | null | undefined

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

/** ExcelJS is ~1 MB, so it is only loaded when someone actually exports. */
export async function createWorkbook(): Promise<Workbook> {
  const mod = await import("exceljs")
  const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "HFCL Admin"
  workbook.created = new Date()
  return workbook
}

export async function saveWorkbook(workbook: Workbook, filename: string): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: XLSX_MIME })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const THIN = { style: "thin" as const, color: { argb: "FFBFBFBF" } }

export interface TableSheetOptions {
  sheetName?: string
  title?: string
}

/**
 * Adds rows as a formatted sheet: optional title line, bold frozen header with filters,
 * borders, and column widths fitted to the content. Numbers stay numeric so Excel can sum them.
 */
export function addTableSheet(workbook: Workbook, headers: string[], rows: Cell[][], options: TableSheetOptions = {}) {
  // Sheet names are capped at 31 chars and may not contain []:*?/\
  const sheet = workbook.addWorksheet((options.sheetName ?? "Report").replace(/[[\]:*?/\\]/g, " ").slice(0, 31))

  let headerRowNumber = 1
  if (options.title) {
    const titleRow = sheet.addRow([options.title])
    titleRow.font = { name: "Arial", size: 12, bold: true }
    sheet.mergeCells(1, 1, 1, Math.max(1, headers.length))
    sheet.addRow([])
    headerRowNumber = 3
  }

  const headerRow = sheet.addRow(headers)
  headerRow.font = { name: "Arial", size: 10, bold: true }
  headerRow.alignment = { vertical: "middle", wrapText: true }
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E6E6" } }
    cell.border = { top: THIN, left: THIN, bottom: THIN, right: THIN }
  })

  for (const values of rows) {
    const row = sheet.addRow(values.map((v) => (typeof v === "boolean" ? (v ? "Yes" : "No") : (v ?? null))))
    row.font = { name: "Arial", size: 10 }
    for (let c = 1; c <= headers.length; c++) {
      row.getCell(c).border = { top: THIN, left: THIN, bottom: THIN, right: THIN }
    }
  }

  headers.forEach((header, i) => {
    const longest = rows.reduce((max, r) => Math.max(max, String(r[i] ?? "").length), header.length)
    sheet.getColumn(i + 1).width = Math.min(50, Math.max(8, longest + 2))
  })
  sheet.views = [{ state: "frozen", ySplit: headerRowNumber }]
  if (headers.length) {
    sheet.autoFilter = { from: { row: headerRowNumber, column: 1 }, to: { row: headerRowNumber, column: headers.length } }
  }
  sheet.pageSetup = {
    orientation: headers.length > 8 ? "landscape" : "portrait",
    paperSize: 9, // A4
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: `${headerRowNumber}:${headerRowNumber}`,
  }
  return sheet
}

/** Downloads rows as a single-sheet .xlsx (see `addTableSheet`). */
export async function downloadExcel(
  filename: string,
  headers: string[],
  rows: Cell[][],
  options: TableSheetOptions = {}
): Promise<void> {
  const workbook = await createWorkbook()
  addTableSheet(workbook, headers, rows, options)
  await saveWorkbook(workbook, filename)
}
