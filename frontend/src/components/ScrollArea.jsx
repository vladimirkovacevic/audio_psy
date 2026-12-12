import { useCallback, useEffect, useRef, useState } from 'react'

const MIN_THUMB = 28
const TRACK_INSET = 4

// A scrollable box with a scroll-position indicator along its right edge.
//
// Phones (and macOS/iPad with a trackpad) use overlay scrollbars that stay hidden
// until you start scrolling, so there is no way to tell how much text is there.
// Whenever the native scrollbar takes up no space (overlay, or hidden on touch
// devices by .scroll-area in index.css) this always-visible indicator is shown
// instead. Classic scrollbars (Windows/Linux desktop) are left alone.
export default function ScrollArea({ children, className = '' }) {
  const scrollRef = useRef(null)
  const contentRef = useRef(null)
  const [thumb, setThumb] = useState(null)

  const update = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const { scrollTop, scrollHeight, clientHeight } = el
    const cs = getComputedStyle(el)
    const nativeBarWidth =
      el.offsetWidth - el.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth)
    if (scrollHeight <= clientHeight + 1 || nativeBarWidth >= 1) {
      setThumb((prev) => (prev === null ? prev : null))
      return
    }
    const trackHeight = clientHeight - TRACK_INSET * 2
    const height = Math.max(MIN_THUMB, Math.round((clientHeight / scrollHeight) * trackHeight))
    const progress = Math.min(1, Math.max(0, scrollTop / (scrollHeight - clientHeight)))
    const top = Math.round(progress * (trackHeight - height))
    setThumb((prev) => (prev && prev.top === top && prev.height === height ? prev : { top, height }))
  }, [])

  useEffect(() => {
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    // Re-measure when the box or its content changes size (e.g. a new summary).
    const observer = new ResizeObserver(update)
    if (scrollRef.current) observer.observe(scrollRef.current)
    if (contentRef.current) observer.observe(contentRef.current)
    return () => observer.disconnect()
  }, [update])

  return (
    <div className="relative">
      <div ref={scrollRef} onScroll={update} className={`scroll-area ${className}`}>
        <div ref={contentRef}>{children}</div>
      </div>
      {thumb && (
        <div
          className="absolute right-1 w-1.5 rounded-full bg-white/10 pointer-events-none"
          style={{ top: TRACK_INSET, bottom: TRACK_INSET }}
          aria-hidden="true"
        >
          <div
            className="absolute inset-x-0 rounded-full bg-psy-light/70"
            style={{ top: thumb.top, height: thumb.height }}
          />
        </div>
      )}
    </div>
  )
}
