import { cookies } from "next/headers"
import { SectionCards } from "@/components/section-cards"
import { TodayTestingOverview } from "@/components/pages/reports/today-overview"
import { LimitSummaryOverview } from "@/components/pages/reports/limit-summary"
import type { LoginResponse } from "@/lib/schema/auth.schema"

function indiaGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())
  )
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

export default async function Page() {
  let user: LoginResponse["user"] | null = null
  try {
    const userCookie = (await cookies()).get("user")?.value
    if (userCookie) user = JSON.parse(userCookie)
  } catch {
    // ignore malformed cookie
  }
  const firstName = user?.first_name?.trim()
  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date())

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[1.625rem] leading-tight font-semibold">
          {indiaGreeting()}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{today}. Here is how OTDR testing is going today.</p>
      </div>
      <SectionCards />
      <TodayTestingOverview />
      <LimitSummaryOverview />
    </div>
  )
}
