"use client"

import { useSyncExternalStore } from "react"

import type { LoginResponse } from "@/lib/schema/auth.schema"

export type SessionUser = LoginResponse["user"]

/** Role identifiers allowed to verify batch sessions (matches user_roles.identifier). */
const BATCH_VERIFIER_ROLES = new Set(["admin", "plant_supervisor"])
const BATCH_VERIFIER_ROLE_NAMES = new Set(["it admin", "plant supervisor"])

function readUserCookie(): string {
  if (typeof document === "undefined") return ""
  return document.cookie.split("; ").find((c) => c.startsWith("user=")) ?? ""
}

function parse(cookie: string): SessionUser | null {
  if (!cookie) return null
  try {
    return JSON.parse(decodeURIComponent(cookie.slice("user=".length))) as SessionUser
  } catch {
    return null
  }
}

let cachedCookie = ""
let cachedUser: SessionUser | null = null

function getSnapshot(): SessionUser | null {
  const cookie = readUserCookie()
  if (cookie !== cachedCookie) {
    cachedCookie = cookie
    cachedUser = parse(cookie)
  }
  return cachedUser
}

const subscribe = () => () => {}

/** The logged-in user from the `user` cookie; null during server render. */
export function useSessionUser(): SessionUser | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null)
}

const ADMIN_ROLE_ID = 4

/** IT admins change batches (the API enforces the same rule). Testers create batches in the QA app. */
export function isAdmin(user: SessionUser | null): boolean {
  if (!user) return false
  return user.role_id === ADMIN_ROLE_ID || (user.role_identifier ?? "").trim().toLowerCase() === "admin"
}

/** Admins and plant supervisors may verify batch sessions (the API enforces the same rule). */
export function canVerifyBatches(user: SessionUser | null): boolean {
  if (!user) return false
  return (
    BATCH_VERIFIER_ROLES.has((user.role_identifier ?? "").trim().toLowerCase()) ||
    BATCH_VERIFIER_ROLE_NAMES.has((user.role_name ?? "").trim().toLowerCase())
  )
}
