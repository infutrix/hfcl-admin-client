"use client"

import { RefreshCwIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

type RetryButtonProps = {
  onRetry: () => void
  disabled?: boolean
  className?: string
  label?: string
}

export function RetryButton({
  onRetry,
  disabled = false,
  className,
  label = "Try again",
}: RetryButtonProps) {
  return (
    <Button type="button" variant="outline" onClick={onRetry} disabled={disabled} className={className}>
      <RefreshCwIcon className="size-4" />
      {label}
    </Button>
  )
}
