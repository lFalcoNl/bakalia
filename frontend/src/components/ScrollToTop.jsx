import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Every new page opens at the top. The jump is instant and happens before the
// page is painted: the site's smooth scrolling would otherwise glide up while
// the content changes, get cut short, and leave the new page half scrolled.
// The browser's own restore on Back would fight the jump above
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

export default function ScrollToTop() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  return null
}
