"use client"

import { useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  CheckIcon,
  TagsIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { CABLE_TYPES_DATA } from "@/lib/data/cable-types"
import { getErrorMessage } from "@/lib/helper/apiClient"
import { useCreateCableType } from "@/lib/hooks/use-cable-types"
import { cableTypeKeys } from "@/lib/queries/query-keys"

const CableTypesAddPage = () => {
  const queryClient = useQueryClient()

  const [selectedCableType, setSelectedCableType] = useState("")
  const [selectionError, setSelectionError] = useState("")

  const createMutation = useCreateCableType()
  const selectedTypeConfig = useMemo(
    () => CABLE_TYPES_DATA.types.find((cableType) => cableType.type === selectedCableType),
    [selectedCableType]
  )
  function handleCreateCableType() {
    if (!selectedTypeConfig) {
      setSelectionError("Cable type is required")
      return
    }

    createMutation.mutate(
      {
        name: selectedTypeConfig.type,
        attributes: selectedTypeConfig.attributes.map((attribute) => ({ ...attribute })),
        status: true,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: cableTypeKeys.list(),
          })
          setSelectedCableType("")
          setSelectionError("")
          console.log("Cable type created successfully", selectedTypeConfig)
        },
      }
    )
  }

  function handleCancelSelection() {
    setSelectedCableType("")
    setSelectionError("")
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[1.625rem] leading-tight font-semibold">Add Cable Type</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Select a cable type to add it with predefined attributes
        </p>
      </div>

      <div className="space-y-1.5 max-w-xs">
        <Label htmlFor="cable-type-select">Cable Type</Label>
        <Select
          value={selectedCableType}
          onValueChange={(value) => {
            setSelectedCableType(value)
            if (selectionError) setSelectionError("")
          }}
        >
          <SelectTrigger id="cable-type-select" className="w-full" aria-invalid={!!selectionError}>
            <SelectValue placeholder="Select a cable type" />
          </SelectTrigger>
          <SelectContent>
            {CABLE_TYPES_DATA.types.map((cableType) => (
              <SelectItem key={cableType.type} value={cableType.type}>
                {cableType.type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectionError && <p className="text-xs text-destructive">{selectionError}</p>}
      </div>

      {createMutation.isError && (
        <p className="text-sm text-destructive">
          {getErrorMessage(createMutation.error, "Failed to create cable type.")}
        </p>
      )}

      {selectedTypeConfig && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-card shadow-card ring-1 ring-border p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TagsIcon className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Attributes
              </h2>
            </div>
            <Separator />

            <div className="flex flex-wrap gap-2">
              {selectedTypeConfig.attributes.map((attribute) => (
                <span
                  key={attribute.attribute_name}
                  className="inline-flex items-center rounded-lg border border-primary/20 bg-primary/8 px-3 py-1 text-sm font-medium text-primary capitalize"
                >
                  {attribute.attribute_name}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleCreateCableType}
              disabled={createMutation.isPending}
              className="gap-1"
            >
              <CheckIcon className="size-4" />
              {createMutation.isPending ? "Adding..." : "Add Cable Type"}
            </Button>
            <Button
              variant="outline"
              onClick={handleCancelSelection}
              disabled={createMutation.isPending}
              className="gap-1"
            >
              <XIcon className="size-4" />
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CableTypesAddPage
