import Link from "next/link"
import { HomeIcon, LogInIcon, SearchXIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_20%_20%,rgba(38,61,128,0.16),transparent_40%),radial-gradient(circle_at_80%_10%,rgba(15,23,42,0.08),transparent_35%),linear-gradient(to_bottom,#f8fbff,#f3f6fd)] px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.1)_1px,transparent_1px)] bg-size-[56px_56px]" />

      <Card className="relative z-10 w-full max-w-2xl border border-border/70 bg-card/95 shadow-xl backdrop-blur-sm">
        <CardHeader className="gap-3 border-b border-border/60 pb-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-muted/50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            <SearchXIcon className="size-3.5" />
            Page Not Found
          </div>
          <CardTitle className="text-3xl leading-tight sm:text-4xl">404</CardTitle>
          <CardDescription className="max-w-xl text-base">
            The page you requested does not exist, may have been removed, or is currently unavailable.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 py-6 text-sm text-muted-foreground">
          <p>Try navigating from the dashboard menu or return to a known entry point.</p>
          <p>If this is unexpected, verify the URL and your access permissions.</p>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-2 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="outline" asChild>
            <Link href="/">
              <HomeIcon />
              Go To Dashboard
            </Link>
          </Button>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" asChild>
              <Link href="/login">
                <LogInIcon />
                Login
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/">Back To Home</Link>
            </Button>
          </div>
        </CardFooter>
      </Card>
    </main>
  )
}
