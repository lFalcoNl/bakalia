// Shows a long list in parts: the first `step` items at once, the next part
// each time the sentinel element scrolls near the screen. Starts over when the
// list itself changes (search, sort, category), so results always show from the top.
import { useEffect, useRef, useState } from 'react'

export default function useProgressiveList(items, step = 40) {
  const [count, setCount] = useState(step)
  const sentinelRef = useRef(null)

  useEffect(() => { setCount(step) }, [items, step])

  const hasMore = count < items.length
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore) return
    const io = new IntersectionObserver(
      entries => { if (entries.some(e => e.isIntersecting)) setCount(c => c + step) },
      { rootMargin: '800px 0px' } // start loading well before the end is reached
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, step, count])

  return { visible: hasMore ? items.slice(0, count) : items, hasMore, sentinelRef }
}
