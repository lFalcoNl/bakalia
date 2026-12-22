// frontend/src/components/ServerStatus.jsx
// Admin pages: which server the shop is running on right now
import React, { useSyncExternalStore } from 'react'
import { PRIMARY, BACKUP } from '../api/api'
import { getServerStatus, subscribeServerStatus } from '../api/serverStatus'

// "https://bakalia.onrender.com/api" -> "Render"
const hostName = url => {
  let host = ''
  try { host = new URL(url, window.location.origin).hostname } catch { return '' }
  if (host.endsWith('.onrender.com')) return 'Render'
  if (host.endsWith('.vercel.app')) return 'Vercel'
  return host
}

const views = {
  primary: {
    dot: 'bg-tint',
    text: `Основний сервер: ${hostName(PRIMARY)}`,
    hint: 'Магазин працює на основному сервері',
  },
  backup: {
    dot: 'bg-sys-orange',
    text: `Резервний сервер: ${hostName(BACKUP)}`,
    hint: 'Основний сервер не відповідає, тому магазин працює на резервному',
  },
  down: {
    dot: 'bg-sys-red',
    text: 'Сервер не відповідає',
    hint: 'Останній запит залишився без відповіді',
  },
}

export default function ServerStatus() {
  const view = views[useSyncExternalStore(subscribeServerStatus, getServerStatus)]
  if (!view) return null
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap" title={view.hint}>
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${view.dot}`} aria-hidden="true" />
      {view.text}
    </span>
  )
}
