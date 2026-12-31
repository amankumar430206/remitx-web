export const IDLE_LIMIT_MINUTES = 15
export const IDLE_LIMIT_MS = IDLE_LIMIT_MINUTES * 60_000
/** How long before sign-out the warning shows */
export const IDLE_WARNING_MS = 60_000

// Kept outside the auth store so every tab reads one clock without reloading the session
const KEY = 'lastActivity'

export const markActive = () => localStorage.setItem(KEY, String(Date.now()))

export const idleFor = () => {
  const last = Number(localStorage.getItem(KEY))
  return last ? Date.now() - last : 0
}
