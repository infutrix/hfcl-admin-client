"use client"

import { Fragment, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { SearchIcon } from "lucide-react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { getBreadcrumbs, getNavGroups } from "@/lib/navigation"
import type { LoginResponse } from "@/lib/schema/auth.schema"

interface SiteHeaderProps {
  user: LoginResponse["user"] | null
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const groups = getNavGroups(user?.role_id)
  const crumbs = getBreadcrumbs(groups, pathname)

  // Ctrl+K / Cmd+K opens the page search from anywhere.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <header
      data-slot="site-header"
      className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 md:px-4"
    >
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 data-vertical:h-4 data-vertical:self-center" />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList>
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1
            return (
              <Fragment key={`${crumb.label}-${index}`}>
                <BreadcrumbItem className={index === 0 && !last ? "hidden md:inline-flex" : undefined}>
                  {last ? (
                    <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                  ) : crumb.href ? (
                    <BreadcrumbLink asChild>
                      <Link href={crumb.href}>{crumb.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <span>{crumb.label}</span>
                  )}
                </BreadcrumbItem>
                {!last && <BreadcrumbSeparator className={index === 0 ? "hidden md:block" : undefined} />}
              </Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>

      <Button
        variant="outline"
        className="ml-auto w-9 justify-start text-muted-foreground sm:w-64"
        onClick={() => setSearchOpen(true)}
        aria-label="Search pages"
      >
        <SearchIcon data-icon="inline-start" />
        <span className="hidden sm:inline">Search pages</span>
        <Kbd className="ml-auto hidden sm:inline-flex">Ctrl K</Kbd>
      </Button>

      <CommandDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Search pages"
        description="Go to a page of the admin console"
      >
        <CommandInput placeholder="Type a page name..." />
        <CommandList>
          <CommandEmpty>No page matches.</CommandEmpty>
          {groups.map((group) => (
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.url}
                  value={`${group.label} ${item.title}`}
                  onSelect={() => {
                    setSearchOpen(false)
                    router.push(item.url)
                  }}
                >
                  <item.icon />
                  {item.title}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </header>
  )
}
