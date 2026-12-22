// Which API server answered the last request: 'primary', 'backup' or 'down'.
// api.js reports it, the admin pages show it.
let current = null
const listeners = new Set()

export const getServerStatus = () => current

export function setServerStatus(next) {
  if (next === current) return
  current = next
  listeners.forEach(fn => fn())
}

export function subscribeServerStatus(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
