import { LoginForm } from "@/components/login-form"
import { Skeleton } from "@/components/ui/skeleton"
import Image from "next/image"
import { Suspense } from "react"

function LoginFormFallback() {
  return <Skeleton className="h-[420px] w-full rounded-xl" />
}

export default function LoginPage() {
  return (
    <div className="flex min-h-svh">
      <div className="hidden flex-col justify-between bg-brand-soft p-12 text-brand lg:flex lg:w-[44%]">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-card ring-1 ring-border">
            <Image src="/images/logo.png" alt="HFCL" width={26} height={26} />
          </span>
          <span className="text-2xl font-semibold tracking-tight">HFCL OTDR</span>
        </div>

        <div className="flex max-w-md flex-col gap-4">
          <h1 className="text-4xl leading-tight font-semibold">
            Every fiber test, every plant, on one record.
          </h1>
          <p className="text-base leading-relaxed text-brand/70">
            Live OTDR results, cable profiles and batch reports from the shop floor, in one admin console built for
            HFCL manufacturing.
          </p>
        </div>

        <p className="text-sm text-brand/60">HFCL Limited - Optical Fiber Cable QC</p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <Image src="/images/logo.png" alt="HFCL" width={28} height={28} />
            <span className="text-xl font-semibold">HFCL OTDR</span>
          </div>
          <Suspense fallback={<LoginFormFallback />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
