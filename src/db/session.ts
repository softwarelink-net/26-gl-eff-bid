import type { AuthUser } from '@/types'

let currentUser: AuthUser | null = null

export function setSessionUser(user: AuthUser | null) {
  currentUser = user
}

export function getSessionUser() {
  return currentUser
}
