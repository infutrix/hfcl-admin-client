import { LoginForm } from "@/components/login-form"
import { BarChart2, Activity, ShieldCheck } from "lucide-react"
import Image from "next/image"
import { Suspense } from "react"

function LoginFormFallback() {
  return <div className="h-[520px] animate-pulse rounded-xl bg-white" />
}

export default function LoginPage() {
  return (
    <div className="flex min-h-svh">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-10 bg-[#1a4dab] text-white">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 border border-white/20">
            <Image
              src="/images/logo.png"
              alt="HFCL Logo"
              width={24}
              height={24}
              className="brightness-0 invert"
            />
          </div>
          <div>
            <p className="font-bold text-sm tracking-wide leading-none">HFCL OTDR</p>
            <p className="text-[10px] text-white/60 tracking-widest mt-0.5">ADMIN CONSOLE</p>
          </div>
        </div>

        {/* Center Content */}
        <div className="space-y-5">
          <h1 className="text-4xl font-bold leading-tight max-w-sm">
            Centralized control for OFC test operations across plants.
          </h1>
          <p className="text-white/70 text-sm leading-relaxed max-w-sm">
            Real-time OTDR monitoring, version-controlled cable profiles,
            and end-to-end QC traceability — built for HFCL manufacturing.
          </p>
          {/* Stat Cards */}
          {/* <div className="flex gap-3 pt-2">
            <div className="flex flex-col items-start gap-1 border border-white/20 rounded-lg px-4 py-3 bg-white/8">
              <BarChart2 size={18} className="text-white/80" />
              <span className="text-xs font-semibold">3 Plants</span>
            </div>
            <div className="flex flex-col items-start gap-1 border border-white/20 rounded-lg px-4 py-3 bg-white/8">
              <Activity size={18} className="text-white/80" />
              <span className="text-xs font-semibold">22 Devices</span>
            </div>
            <div className="flex flex-col items-start gap-1 border border-white/20 rounded-lg px-4 py-3 bg-white/8">
              <ShieldCheck size={18} className="text-white/80" />
              <span className="text-xs font-semibold">RBAC</span>
            </div>
          </div> */}
        </div>

        {/* Footer */}
        <p className="text-white/40 text-xs">
          {/* © 2026 HFCL Limited  */}
        </p>
      </div>

      {/* Right Panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-gray-50 p-6 md:p-10">
        <div className="w-full max-w-md">
          <Suspense fallback={<LoginFormFallback />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
