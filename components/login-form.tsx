"use client"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, EyeOff, Loader2, Mail, Lock, ShieldCheck } from "lucide-react"
import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { loginSchema, type LoginFormData } from "@/lib/schema/auth.schema"
import Auth from "@/lib/routes/auth.route"

const EMPTY_FORM: LoginFormData = {
  email: "",
  password: "",
}

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [showPassword, setShowPassword] = useState(false)
  const [keepSignedIn, setKeepSignedIn] = useState(true)
  const [formData, setFormData] = useState<LoginFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof LoginFormData, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const reason = searchParams.get("reason")
    if (reason !== "no-access") return

    toast.error("Unauthorized")

    const nextParams = new URLSearchParams(searchParams.toString())
    nextParams.delete("reason")
    const nextUrl = nextParams.toString() ? `${pathname}?${nextParams.toString()}` : pathname
    router.replace(nextUrl)
  }, [pathname, router, searchParams])

  function handleChange(field: keyof LoginFormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)

    const result = loginSchema.safeParse(formData)

    if (!result.success) {
      const fieldErrors: Partial<Record<keyof LoginFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof LoginFormData
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = issue.message
        }
      }
      setErrors(fieldErrors)
      setIsSubmitting(false)
      return
    }

    try {
      const response = await Auth.login(result.data)
      const plantId =
        typeof (response.user as { plant_id?: unknown }).plant_id === "number"
          ? (response.user as { plant_id: number }).plant_id
          : null

      if (plantId !== null) {
        localStorage.setItem("plant_id", String(plantId))
      } else {
        localStorage.removeItem("plant_id")
      }

      toast.success(`Welcome back, ${response.user.first_name}!`)
      router.push("/")
    } catch (err: any) {
      localStorage.removeItem("plant_id")
      const message =
        err?.message ?? err?.error ?? "Login failed. Please try again."
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      {/* Heading */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Sign in</h1>
        <p className="text-sm text-gray-500">
          Use your HFCL corporate credentials to access the console.
        </p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-[11px] font-semibold tracking-widest text-gray-500 uppercase">
            Email
          </label>
          <div className="relative">
            <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              id="email"
              type="email"
              placeholder="rohan.iyer@hfcl.com"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              className={cn("pl-9 bg-white border-gray-200 h-11", errors.email && "border-destructive")}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
          </div>
          {errors.email && (
            <p id="email-error" className="text-destructive text-xs">
              {errors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-[11px] font-semibold tracking-widest text-gray-500 uppercase">
              Password
            </label>
            {/* <button
              type="button"
              className="text-sm font-semibold text-[#1a4dab] hover:underline"
            >
              Forgot?
            </button> */}
          </div>
          <div className="relative">
            <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) => handleChange("password", e.target.value)}
              className={cn("pl-9 pr-10 bg-white border-gray-200 h-11", errors.password && "border-destructive")}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="text-destructive text-xs">
              {errors.password}
            </p>
          )}
        </div>

        {/* Keep me signed in + version */}
        <div className="flex items-center justify-between">
          {/* <label className="flex items-center gap-2 cursor-pointer select-none">
            <Checkbox
              checked={keepSignedIn}
              onCheckedChange={(val) => setKeepSignedIn(val === true)}
            />
            <span className="text-sm text-gray-600">Keep me signed in</span>
          </label> */}
          {/* <span className="text-xs text-gray-400">v 2.4.1</span> */}
        </div>

        {/* Submit */}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 bg-[#1a4dab] hover:bg-[#1540a0] text-white font-semibold text-sm"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing in...
            </>
          ) : (
            "Login"
          )}
        </Button>

        {/* Security notice */}
        <div className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-green-600" />
          <p className="text-xs text-gray-500 leading-relaxed">
            Restricted system. All access is logged and monitored for compliance with HFCL IT security policy.
          </p>
        </div>
      </form>
    </div>
  )
}

