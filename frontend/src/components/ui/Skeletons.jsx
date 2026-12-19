// Grey placeholders in the shape of the real cards, shown while products load,
// so the page has its final layout at once instead of an empty screen.
import React from 'react'

const block = 'bg-gradient-to-r from-black/[0.05] via-black/[0.09] to-black/[0.05] bg-[length:200%_100%] animate-shimmer motion-reduce:animate-none'

function Bar({ className = '' }) {
  return <span className={`block rounded-full ${block} ${className}`} />
}

function Status() {
  return <span className="sr-only">Завантаження товарів</span>
}

// Shop: the same grid and card shapes as ProductCard (tile or list)
export function ProductSkeletons({ view = 'tile', count }) {
  const n = count ?? (view === 'list' ? 6 : 8)
  return (
    <div role="status" aria-live="polite">
      <Status />
      <ul
        aria-hidden="true"
        className={view === 'list'
          ? 'grid grid-cols-1 lg:grid-cols-2 gap-3'
          : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5'}
      >
        {Array.from({ length: n }, (_, i) => (
          <li key={i}>
            {view === 'list' ? (
              <div className="bg-white rounded-3xl shadow-card p-3 flex gap-3">
                <span className={`w-[96px] h-[96px] flex-shrink-0 rounded-2xl ${block}`} />
                <div className="flex-1 min-w-0 py-1 space-y-2.5">
                  <Bar className="h-4 w-4/5" />
                  <Bar className="h-4 w-1/2" />
                  <Bar className="h-6 w-1/3 mt-4" />
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl shadow-card overflow-hidden">
                <span className={`block w-full aspect-square ${block}`} />
                <div className="p-4 space-y-3">
                  <Bar className="h-4 w-4/5" />
                  <Bar className="h-4 w-3/5" />
                  <div className="flex justify-between pt-2">
                    <Bar className="h-6 w-16" />
                    <Bar className="h-6 w-20" />
                  </div>
                  <span className={`block h-12 rounded-2xl ${block}`} />
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

// Admin: table rows on desktop, cards on phones, like the real list
export function AdminProductSkeletons({ desktop }) {
  return (
    <div role="status" aria-live="polite">
      <Status />
      {desktop ? (
        <div aria-hidden="true" className="surface shadow-card">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3 [&+&]:hairline-t">
              <Bar className="h-3 w-8" />
              <span className={`h-10 w-10 rounded-lg flex-shrink-0 ${block}`} />
              <Bar className="h-4 flex-1 max-w-[320px]" />
              <Bar className="h-4 w-28" />
              <Bar className="h-4 w-14 ml-auto" />
              <Bar className="h-4 w-10" />
              <Bar className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : (
        <ul aria-hidden="true" className="grid sm:grid-cols-2 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="surface shadow-card p-3">
              <div className="flex gap-3">
                <span className={`h-16 w-16 rounded-xl flex-shrink-0 ${block}`} />
                <div className="flex-1 space-y-2.5 py-1">
                  <Bar className="h-4 w-4/5" />
                  <Bar className="h-3 w-1/2" />
                </div>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map(k => <span key={k} className={`h-12 rounded-xl ${block}`} />)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
