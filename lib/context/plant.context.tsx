"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

import type { Plant } from "@/lib/schema/plant.schema"
import type { PlantFormData } from "@/lib/schema/plant.schema"
import { AVAILABLE_DEVICES, DUMMY_PLANTS } from "@/lib/data/plants"

// ─── Context shape ────────────────────────────────────────────────────────────

interface PlantContextValue {
  plants: Plant[]
  getPlantById: (id: string) => Plant | undefined
  createPlant: (data: PlantFormData) => Plant
  updatePlant: (id: string, data: PlantFormData) => void
  toggleStatus: (id: string) => void
  deletePlant: (id: string) => void
}

// ─── Context ──────────────────────────────────────────────────────────────────

const PlantContext = createContext<PlantContextValue | null>(null)

// ─── Provider ─────────────────────────────────────────────────────────────────

export function PlantProvider({ children }: { children: ReactNode }) {
  const [plants, setPlants] = useState<Plant[]>(DUMMY_PLANTS)

  function getPlantById(id: string): Plant | undefined {
    return plants.find((p) => p.id === id)
  }

  function generatePlantId(): string {
    const maxNum = plants.reduce((max, p) => {
      const num = parseInt(p.id.replace("PLT-", ""), 10)
      return isNaN(num) ? max : Math.max(max, num)
    }, 0)
    return `PLT-${String(maxNum + 1).padStart(3, "0")}`
  }

  function createPlant(data: PlantFormData): Plant {
    const resolvedDevices = AVAILABLE_DEVICES.filter((d) =>
      data.assignedDeviceIds.includes(d.id)
    )
    const now = new Date().toISOString()
    const newPlant: Plant = {
      id: generatePlantId(),
      name: data.name,
      locationCode: data.locationCode,
      shiftConfiguration: data.shiftConfiguration,
      assignedDevices: resolvedDevices,
      status: "active",
      hasHistoricalRecords: false,
      createdAt: now,
      updatedAt: now,
    }
    setPlants((prev) => [...prev, newPlant])
    return newPlant
  }

  function updatePlant(id: string, data: PlantFormData) {
    const resolvedDevices = AVAILABLE_DEVICES.filter((d) =>
      data.assignedDeviceIds.includes(d.id)
    )
    const now = new Date().toISOString()
    setPlants((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              name: data.name,
              locationCode: data.locationCode,
              shiftConfiguration: data.shiftConfiguration,
              assignedDevices: resolvedDevices,
              updatedAt: now,
            }
          : p
      )
    )
  }

  function toggleStatus(id: string) {
    setPlants((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status: p.status === "active" ? "inactive" : "active",
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    )
  }

  function deletePlant(id: string) {
    setPlants((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <PlantContext.Provider
      value={{
        plants,
        getPlantById,
        createPlant,
        updatePlant,
        toggleStatus,
        deletePlant,
      }}
    >
      {children}
    </PlantContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePlants(): PlantContextValue {
  const ctx = useContext(PlantContext)
  if (!ctx) {
    throw new Error("usePlants must be used within a <PlantProvider>")
  }
  return ctx
}
