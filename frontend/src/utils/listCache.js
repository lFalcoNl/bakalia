// Last loaded copy of a list for this browser tab, so going back to a page
// shows it at once while a fresh copy loads in the background.
const cache = new Map()
export const getCached = key => cache.get(key)
export const setCached = (key, value) => { cache.set(key, value); return value }
