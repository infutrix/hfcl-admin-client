"use client"

import { useState } from "react"
import { Trash2Icon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { isAdmin, useSessionUser } from "@/lib/auth/session-user"
import { useDeleteBatchReport } from "@/lib/hooks/use-batch-cables"

/**
 * Delete action for a batch report (one testing session). Admins only - renders nothing for other
 * roles; the API enforces the same rule. `icon` is the compact row action used in tables.
 */
export function DeleteBatchReportButton({
  sessionId,
  batchName,
  variant = "button",
  onDeleted,
}: {
  sessionId: number
  batchName: string
  variant?: "button" | "icon"
  onDeleted?: () => void
}) {
  const user = useSessionUser()
  const [open, setOpen] = useState(false)
  const mutation = useDeleteBatchReport()

  if (!isAdmin(user)) return null

  function confirm(event: React.MouseEvent) {
    // Keep the dialog open until the request finishes.
    event.preventDefault()
    mutation.mutate(
      { id: sessionId, batchName },
      {
        onSuccess: () => {
          setOpen(false)
          onDeleted?.()
        },
      }
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !mutation.isPending && setOpen(next)}>
      <AlertDialogTrigger asChild>
        {variant === "icon" ? (
          <Button variant="ghost" size="icon-sm" aria-label="Delete report" title="Delete report">
            <Trash2Icon />
          </Button>
        ) : (
          <Button variant="destructive" size="sm">
            <Trash2Icon data-icon="inline-start" />
            Delete report
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete the report for batch {batchName}?</AlertDialogTitle>
          <AlertDialogDescription>
            Its fiber results, physical parameters and length/IOR readings will no longer be shown. This cannot be
            undone from the panel. The batch itself is kept and can be tested again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm} disabled={mutation.isPending}>
            {mutation.isPending && <Spinner data-icon="inline-start" />}
            Delete report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
