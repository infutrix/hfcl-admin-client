export const plantKeys = {
  all: ["plants"] as const,
  list: () => [...plantKeys.all, "list"] as const,
  detail: (id: number) => [...plantKeys.all, "detail", id] as const,
}

export const otdrKeys = {
  all: ["otdr-devices"] as const,
  list: () => [...otdrKeys.all, "list"] as const,
  detail: (id: number | string) => [...otdrKeys.all, "detail", id] as const,
}

export const vernierKeys = {
  all: ["verniers"] as const,
  list: () => [...vernierKeys.all, "list"] as const,
}

export const cableTypeKeys = {
  all: ["cable-types"] as const,
  list: () => [...cableTypeKeys.all, "list"] as const,
  detail: (id: number | string) => [...cableTypeKeys.all, "detail", id] as const,
}

export const cableProfileKeys = {
  all: ["cable-profiles"] as const,
  list: () => [...cableProfileKeys.all, "list"] as const,
  profileColors: () => [...cableProfileKeys.all, "profile-colors"] as const,
  detail: (id: number | string) => [...cableProfileKeys.all, "detail", id] as const,
}

export const userKeys = {
  all: ["users"] as const,
  list: () => [...userKeys.all, "list"] as const,
  detail: (id: number | string) => [...userKeys.all, "detail", id] as const,
}

export const userRoleKeys = {
  all: ["user-roles"] as const,
  list: () => [...userRoleKeys.all, "list"] as const,
}

export const customerKeys = {
  all: ["customers"] as const,
  list: () => [...customerKeys.all, "list"] as const,
  detail: (id: number | string) => [...customerKeys.all, "detail", id] as const,
}

export const sfgStageKeys = {
  all: ["sfg-stages"] as const,
  list: () => [...sfgStageKeys.all, "list"] as const,
}

export const batchKeys = {
  all: ["batches"] as const,
  list: () => [...batchKeys.all, "list"] as const,
  detail: (id: number | string) => [...batchKeys.all, "detail", id] as const,
}

export const batchCableProfileKeys = {
  all: ["batch-cable-profiles"] as const,
  list: () => [...batchCableProfileKeys.all, "list"] as const,
  detail: (id: number | string) => [...batchCableProfileKeys.all, "detail", id] as const,
}

export const batchFiberTestingKeys = {
  all: ["batch-fiber-testing"] as const,
  saved: (batchCableProfileId: number | string) =>
    [...batchFiberTestingKeys.all, "saved", batchCableProfileId] as const,
}

export const wavelengthKeys = {
  all: ["wavelengths"] as const,
  list: () => [...wavelengthKeys.all, "list"] as const,
  configList: () => [...wavelengthKeys.all, "config-list"] as const,
  detail: (id: number | string) => [...wavelengthKeys.all, "detail", id] as const,
}

export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: (roleId: number | string) => [...dashboardKeys.all, "summary", roleId] as const,
}
export const reportKeys = {
  all: ["reports"] as const,
  filters: () => [...reportKeys.all, "filters"] as const,
  testing: (params: object) => [...reportKeys.all, "testing", params] as const,
  employees: (params: object) => [...reportKeys.all, "employees", params] as const,
  batches: (params: object) => [...reportKeys.all, "batches", params] as const,
  batchSession: (id: number | string) => [...reportKeys.all, "batch-session", id] as const,
  live: (plantId: number | string) => [...reportKeys.all, "live", plantId] as const,
  limitSummary: (params: object) => [...reportKeys.all, "limit-summary", params] as const,
  fiberTests: (fiberId: number) => [...reportKeys.all, "fiber-tests", fiberId] as const,
}
