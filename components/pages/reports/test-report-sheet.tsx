import type { ReactNode } from "react"

import type { TestReport } from "@/lib/reports/test-report"
import { cn } from "@/lib/utils"

/**
 * Print layout of the Final Sheathing Test Report — same grid as the Excel export
 * (lib/reports/test-report-excel.ts). Always black on white; the table header repeats on every page.
 */

const CELL = "border border-black px-1 py-px align-middle"
const VALUE = "text-[#0000ff]"

function Td({ children, className, span }: { children?: ReactNode; className?: string; span?: number }) {
  return (
    <td colSpan={span} className={cn(CELL, className)}>
      {children}
    </td>
  )
}

function Label({ children, span }: { children: ReactNode; span?: number }) {
  return (
    <Td span={span} className="font-bold">
      {children}
    </Td>
  )
}

function Value({ children, span }: { children: ReactNode; span?: number }) {
  return (
    <Td span={span} className={VALUE}>
      {children}
    </Td>
  )
}

/** Fiber No. | Tube | IBR | Fiber Color | one column per wavelength (at least three). */
function Columns({ nmCols }: { nmCols: number }) {
  return (
    <colgroup>
      <col style={{ width: "10%" }} />
      <col style={{ width: "14%" }} />
      <col style={{ width: "15%" }} />
      <col style={{ width: "15%" }} />
      {Array.from({ length: nmCols }, (_, i) => (
        <col key={i} style={{ width: `${46 / nmCols}%` }} />
      ))}
    </colgroup>
  )
}

export function TestReportSheet({ report, className }: { report: TestReport; className?: string }) {
  const nmCols = Math.max(3, report.wavelengths.length)
  const span = 4 + nmCols
  const pad = (n: number) => Array.from({ length: n }, (_, i) => i)
  const table = "w-full table-fixed border-collapse"

  return (
    <div
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
      className={cn("bg-white text-[9pt] leading-tight text-black [print-color-adjust:exact]", className)}
    >
      <div className="text-center text-[12pt] font-bold">
        <p>{report.company}</p>
        <p>{report.formerly}</p>
        <p className="mt-3">{report.title}</p>
        <p>{report.standard}</p>
      </div>

      <table className={cn(table, "mt-3")}>
        <Columns nmCols={nmCols} />
        <tbody>
          {[report.formatNo, report.revNo].map((line) => (
            <tr key={line}>
              <td colSpan={5} />
              <Label span={nmCols - 1}>{line}</Label>
            </tr>
          ))}
          <tr>
            <td colSpan={span} className="h-3" />
          </tr>
          {report.info.map((line) => (
            <tr key={line.left[0]}>
              <Label span={2}>{line.left[0]}</Label>
              <Value span={2}>{line.left[1]}</Value>
              <td />
              {line.right ? (
                <>
                  <Label>{line.right[0]}</Label>
                  <Value span={nmCols - 2}>{line.right[1]}</Value>
                </>
              ) : (
                <td colSpan={nmCols - 1} />
              )}
            </tr>
          ))}
          <tr>
            <td colSpan={span} className="h-3" />
          </tr>
          <tr>
            <Label span={2}>Grp Refractive Index</Label>
            {report.wavelengths.map((w) => (
              <Td key={w.nm} className="text-center font-bold">
                {w.nm} nm
              </Td>
            ))}
          </tr>
          <tr>
            <Label span={2}>IOR</Label>
            {report.wavelengths.map((w) => (
              <Td key={w.nm} className="text-center font-bold">
                {w.ior ?? ""}
              </Td>
            ))}
          </tr>
        </tbody>
      </table>

      <table className={cn(table, "mt-3")}>
        <Columns nmCols={nmCols} />
        <thead className="font-bold">
          <tr>
            {["Fiber No.", "Tube Color", "IBR Coding", "Fiber Color"].map((h) => (
              <th key={h} rowSpan={3} className={CELL}>
                {h}
              </th>
            ))}
            <th colSpan={nmCols} className={CELL}>
              Attenuation (dB/Km)
            </th>
          </tr>
          <tr>
            {pad(nmCols).map((i) => (
              <th key={i} className={CELL}>
                {report.wavelengths[i] ? `${report.wavelengths[i].nm} nm` : ""}
              </th>
            ))}
          </tr>
          <tr>
            {pad(nmCols).map((i) => (
              <th key={i} className={CELL}>
                {report.wavelengths[i]?.limit ?? ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row) => (
            <tr key={row.fiber} className="break-inside-avoid">
              <Td className="text-center font-bold">{row.fiber}</Td>
              <Td className="font-bold">{row.tube}</Td>
              <Td className="font-bold">{row.coding}</Td>
              <Td className="font-bold">{row.color}</Td>
              {pad(nmCols).map((i) => {
                const reading = row.readings[i]
                const out = reading?.status === "out_of_range"
                return (
                  <Td key={i} className={cn("text-center tabular-nums", out ? "bg-[#ff0000]" : VALUE)}>
                    {reading?.value ?? ""}
                  </Td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <table className={cn(table, "break-inside-avoid")}>
        <Columns nmCols={nmCols} />
        <tbody>
          <tr>
            <Label>Remarks</Label>
            <Value span={span - 1}>{report.remarks}</Value>
          </tr>
          <tr>
            <td colSpan={span} className="h-3" />
          </tr>
          <tr>
            <Label span={span}>Physical Parameters</Label>
          </tr>
          {report.physical.map(([leftLabel, leftValue, rightLabel, rightValue]) => (
            <tr key={leftLabel}>
              <Label span={3}>{leftLabel}</Label>
              <Value>{leftValue}</Value>
              <Label span={nmCols - 1}>{rightLabel}</Label>
              <Value>{rightValue}</Value>
            </tr>
          ))}
          <tr>
            <td colSpan={span} className="h-3" />
          </tr>
          <tr>
            <Label>Tested By</Label>
            <Value span={span - 1}>{report.testedBy}</Value>
          </tr>
          <tr>
            <Label>Verified By</Label>
            <Value span={span - 1}>{report.verifiedBy}</Value>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
