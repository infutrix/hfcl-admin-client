import { ShieldCheckIcon, UserRoundIcon } from "lucide-react"
import { cookies } from "next/headers"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import type { LoginResponse } from "@/lib/schema/auth.schema"

function formatDate(value: string | undefined): string {
  if (!value) return "-"

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "-"

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function getUserInitials(user: LoginResponse["user"] | null): string {
  if (!user) return "NA"

  const firstInitial = user.first_name?.trim()?.[0] ?? ""
  const lastInitial = user.last_name?.trim()?.[0] ?? ""
  const initials = `${firstInitial}${lastInitial}`.toUpperCase()

  return initials || "NA"
}

async function getSessionUser(): Promise<LoginResponse["user"] | null> {
  const cookieStore = await cookies()
  const userCookie = cookieStore.get("user")?.value
  if (!userCookie) return null

  try {
    return JSON.parse(userCookie) as LoginResponse["user"]
  } catch {
    return null
  }
}

const Setting = async () => {
  const user = await getSessionUser()

  const firstName = user?.first_name?.trim() || "-"
  const lastName = user?.last_name?.trim() || "-"
  const fullName = [user?.first_name?.trim(), user?.last_name?.trim()]
    .filter(Boolean)
    .join(" ")
  const role = user?.role_name?.trim() || (typeof user?.role_id === "number" ? `Role ${user.role_id}` : "-")
  const plant = typeof user?.plant_id === "number" ? `Plant ${user.plant_id}` : "-"
  const joinedOn = formatDate(user?.created_at)

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Review account information and update your password.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="border border-border/60">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <UserRoundIcon className="size-4 text-muted-foreground" />
                  User Details
                </CardTitle>
                {/* <CardDescription>
                  Account profile information is currently view-only.
                </CardDescription> */}
              </div>
              {/* <Badge variant="outline" className="bg-muted/40">
                Read only
              </Badge> */}
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-muted/20 p-4">
              <Avatar size="lg">
                <AvatarFallback>{getUserInitials(user)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-base font-medium">{fullName || "-"}</p>
                <p className="text-sm text-muted-foreground">{user?.email || "-"}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="first-name">First Name</Label>
                <Input id="first-name" value={firstName} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="last-name">Last Name</Label>
                <Input id="last-name" value={lastName} readOnly />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" value={user?.email || "-"} readOnly />
              </div>
              {/* <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" value="-" readOnly />
              </div> */}
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Input id="role" value={role} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plant">Plant</Label>
                <Input id="plant" value={plant} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="employee-id">Employee ID</Label>
                <Input id="employee-id" value={String(user?.id ?? "-")} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="joined-on">Joined On</Label>
                <Input id="joined-on" value={joinedOn} readOnly />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheckIcon className="size-4 text-muted-foreground" />
              Change Password
            </CardTitle>
            {/* <CardDescription>
              Password update UI only. API integration can be added next.
            </CardDescription> */}
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <Input id="current-password" type="password" placeholder="Enter current password" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input id="new-password" type="password" placeholder="Enter new password" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Re-enter new password"
              />
            </div>

            {/* <Separator />

            <div className="rounded-2xl border border-border/60 bg-muted/20 p-4">
              <p className="text-sm font-medium">Password requirements</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                <li>Minimum 8 characters</li>
                <li>At least one uppercase letter</li>
                <li>At least one number</li>
                <li>At least one special character</li>
              </ul>
            </div> */}
          </CardContent>

          <CardFooter className="justify-end gap-2">
            {/* <Button variant="outline" type="button">
              Cancel
            </Button> */}
            <Button type="button">Update Password</Button>
          </CardFooter>
        </Card>
      </div>
    </section>
  )
}

export default Setting