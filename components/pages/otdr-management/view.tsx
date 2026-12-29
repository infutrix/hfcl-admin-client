"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"
import {
  ArrowLeftIcon, PencilIcon, PowerIcon, PowerOffIcon, Trash2Icon, ChevronRightIcon,
} from "lucide-react"

import { getErrorMessage } from "@/lib/helper/apiClient"
import {
  useDeleteOtdrDevice,
  useOtdrDevice,
  useUpdateOtdrDevice,
} from "@/lib/hooks/use-otdr"
import type { OtdrDevice } from "@/lib/schema/otdr.schema"
import { CalibrationBadge, fmtDueDate } from "@/components/calibration-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

function StatusBadge({ status }: { status: OtdrDevice["status"] }) {
  return (
    <Badge variant="outline" className={
      status
        ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
        : "border-border bg-muted/30 text-muted-foreground"
    }>
      {status ? "Active" : "Inactive"}
    </Badge>
  )
}

function DetailItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  )
}

export function OtdrViewPage({ deviceId }: { deviceId: string }) {
  const router = useRouter()
  const { data: device, isLoading, isError, error } = useOtdrDevice(deviceId)
  const updateOtdrMutation = useUpdateOtdrDevice()
  const deleteOtdrMutation = useDeleteOtdrDevice({
    onSuccess: () => {
      router.push("/otdr-management")
    },
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">Loading device details...</p>
      </div>
    )
  }

  if (isError || !device) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-muted-foreground">
          {isError ? getErrorMessage(error, "Device not found.") : "Device not found."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/otdr-management">Back to OTDR Registry</Link>
        </Button>
      </div>
    )
  }

  async function handleToggleStatus() {
    if (!device) return
    updateOtdrMutation.mutate({
      id: device.id,
      data: {
        device_name: device.device_name,
        device_id: device.device_id,
        ip_address: device.ip_address,
        port: device.port,
        manufacturer: device.manufacturer,
        model: device.model,
        serial_number: device.serial_number,
        plant_id: device.plant_id,
        calibration_due_date: device.calibration_due_date ?? null,
        status: !device.status,
      },
    })
  }

  function handleDelete() {
    if (!device) return
    toast.warning(`Delete "${device.device_name}"?`, {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => deleteOtdrMutation.mutate(device.id),
      },
      cancel: { label: "Cancel", onClick: () => {} },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/otdr-management" className="hover:text-foreground transition-colors">OTDR Registry</Link>
        <ChevronRightIcon className="size-3.5" />
        <span className="text-foreground font-medium truncate max-w-xs">{device.device_name}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeftIcon />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[1.625rem] leading-tight font-semibold">{device.device_name}</h1>
              <StatusBadge status={device.status} />
            </div>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">#{device.id} · {device.device_id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleToggleStatus}>
            {device.status ? <><PowerOffIcon />Deactivate</> : <><PowerIcon />Activate</>}
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2Icon />Delete
          </Button>
          <Button size="sm" onClick={() => router.push(`/otdr-management/${device.id}/edit`)}>
            <PencilIcon />Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Device Identity</h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="System ID" value={String(device.id)} mono />
            <DetailItem label="Device ID" value={device.device_id} mono />
            <DetailItem label="Serial Number" value={device.serial_number} mono />
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Calibration Due Date</p>
              <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {fmtDueDate(device.calibration_due_date)}
                <CalibrationBadge dueDate={device.calibration_due_date} />
              </div>
            </div>
            <DetailItem label="Plant ID" value={String(device.plant_id)} mono />
            {device.created_at && <DetailItem label="Created" value={formatDate(device.created_at)} />}
            {device.modified_at && <DetailItem label="Last Updated" value={formatDate(device.modified_at)} />}
          </div>
        </div>

        <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Hardware &amp; Connectivity</h2>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <DetailItem label="Manufacturer" value={device.manufacturer} />
            <DetailItem label="Model" value={device.model} />
            <DetailItem label="IP Address" value={device.ip_address} mono />
            <DetailItem label="TCP Port" value={String(device.port)} mono />
          </div>
        </div>
      </div>

      {device.status === false && (
        <p className="text-xs text-muted-foreground">
          * This device is currently inactive and blocked from measurements. Activate it to resume operations.
        </p>
      )}
    </div>
  )
}
