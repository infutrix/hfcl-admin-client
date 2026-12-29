"use client"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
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
    } catch (err) {
      localStorage.removeItem("plant_id")
      const { message: errorMessage, error } = (err ?? {}) as { message?: string; error?: string }
      const message = errorMessage ?? error ?? "Login failed. Please try again."
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <div className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] leading-tight font-semibold">Sign in</h1>
        <p className="text-sm text-muted-foreground">Use your HFCL corporate credentials to access the console.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!errors.email || undefined}>
            <FieldLabel htmlFor="email">Work email</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupAddon>
                <Mail />
              </InputGroupAddon>
              <InputGroupInput
                id="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                aria-invalid={!!errors.email || undefined}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
            </InputGroup>
            {errors.email && <FieldError id="email-error">{errors.email}</FieldError>}
          </Field>

          <Field data-invalid={!!errors.password || undefined}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupAddon>
                <Lock />
              </InputGroupAddon>
              <InputGroupInput
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                aria-invalid={!!errors.password || undefined}
                aria-describedby={errors.password ? "password-error" : undefined}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {errors.password && <FieldError id="password-error">{errors.password}</FieldError>}
          </Field>

          <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full">
            {isSubmitting ? (
              <>
                <Loader2 data-icon="inline-start" className="animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>

          <Alert>
            <ShieldCheck />
            <AlertDescription>
              Restricted system. All access is logged and monitored for compliance with HFCL IT security policy.
            </AlertDescription>
          </Alert>
        </FieldGroup>
      </form>
    </div>
  )
}
