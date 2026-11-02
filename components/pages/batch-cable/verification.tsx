"use client"

import { useState } from "react"
import { BadgeCheckIcon, CircleDashedIcon, Loader2Icon, ShieldCheckIcon, ShieldOffIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { canVerifyBatches, useSessionUser } from "@/lib/auth/session-user"
import { useSetBatchVerified } from "@/lib/hooks/use-batch-cables"
import { fmtDateTime } from "@/lib/reports/format"

/** Display name of a batch_cable_profiles.verified_by user. */
export function verifierName(user: { id: number; first_name: string; last_name: string } | null | undefined): string | null {
  return user ? [user.first_name, user.last_name].filter(Boolean).join(" ") || `User #${user.id}` : null
}

export function VerificationBadge({ verifiedBy, verifiedAt }: { verifiedBy: string | null; verifiedAt?: string | null }) {
  if (!verifiedBy) {
    return (
      <Badge variant="outline" className="border-dashed border-border text-muted-foreground">
        <CircleDashedIcon /> Not verified
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      title={verifiedAt ? `Verified ${fmtDateTime(verifiedAt)}` : undefined}
      className="border-green-600/30 bg-green-500/10 text-green-700 dark:text-green-400"
    >
      <BadgeCheckIcon /> Verified by {verifiedBy}
    </Badge>
  )
}

/**
 * Verify / remove-verification button for admins and plant supervisors; renders nothing for
 * other roles. `warnings` (e.g. untested fibers) are listed in the confirmation.
 */
export function VerifyBatchButton({
  sessionId,
  batchName,
  verified,
  warnings = [],
}: {
  sessionId: number | string
  batchName: string
  verified: boolean
  warnings?: string[]
}) {
  const user = useSessionUser()
  const [open, setOpen] = useState(false)
  const mutation = useSetBatchVerified()

  if (!canVerifyBatches(user)) return null

  function confirm() {
    mutation.mutate({ id: sessionId, verified: !verified }, { onSuccess: () => setOpen(false) })
  }

  return (
    <>
      <Button variant={verified ? "outline" : "default"} size="sm" onClick={() => setOpen(true)}>
        {verified ? <ShieldOffIcon /> : <ShieldCheckIcon />}
        {verified ? "Remove verification" : "Verify"}
      </Button>

      <Dialog open={open} onOpenChange={(next) => !mutation.isPending && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{verified ? "Remove verification?" : "Verify this batch session?"}</DialogTitle>
            <DialogDescription>
              {verified
                ? `"${batchName}" will go back to not verified, and its test report will no longer show a verifier.`
                : `You will be recorded as the verifier of "${batchName}", and your name will appear under "Verified By" on its test report.`}
            </DialogDescription>
          </DialogHeader>
          {!verified && warnings.length > 0 && (
            <ul className="list-disc space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 py-2 pr-3 pl-7 text-sm text-amber-800 dark:text-amber-300">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button variant={verified ? "destructive" : "default"} onClick={confirm} disabled={mutation.isPending}>
              {mutation.isPending && <Loader2Icon className="animate-spin" />}
              {verified ? "Remove verification" : "Verify"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
