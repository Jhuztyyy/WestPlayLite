import { type ReactNode, useEffect, useRef } from 'react'
import './liteMarquee.css'

/** How long the text rests at each end, ms (long: a still line costs the page nothing). */
const REST_MS = 2600
/** How fast it moves, page pixels a second (readable, and slow enough that every frame is a small step). */
const SPEED = 38

/**
 * A line of text that scrolls when it is too long for its room, and only then (WestPlay Lite's). Made to cost little on
 * a weak PC, where a page that moves all the time is captured and drawn by the game all the time:
 * - it is measured when it's put on the page and when its room changes (one ResizeObserver), never by a timer;
 * - a line that fits does nothing at all (no animation, no layer);
 * - the motion is a transform, which the graphics card does by itself, with long rests at both ends (the page is
 *   still then), the whole trip about a third of the time;
 * - it stops while the line is out of sight (a panel that's closed or slid away, a window that's hidden) and for
 *   a player who asked the system for less motion (the line is then cut with an ellipsis, as any line).
 * `watch` is what the line says (as a string): the motion starts over when it changes, and not when the page
 * is drawn again for something else.
 */
export function Marquee({ children, watch, className }: { children: ReactNode; watch: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null)
  const line = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const outer = box.current
    const inner = line.current
    if (!outer || !inner) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let animation: Animation | null = null
    let seen = true

    const settle = () => {
      animation?.cancel()
      animation = null
      const overflow = Math.ceil(inner.offsetWidth - outer.clientWidth)
      const moves = overflow > 2 && !reduced
      outer.dataset.scroll = moves ? 'true' : 'false'
      if (!moves) return
      const trip = (overflow / SPEED) * 1000
      const total = REST_MS * 2 + trip * 2
      animation = inner.animate(
        [
          { transform: 'translateX(0)', offset: 0 },
          { transform: 'translateX(0)', offset: REST_MS / total },
          { transform: `translateX(${-overflow}px)`, offset: (REST_MS + trip) / total },
          { transform: `translateX(${-overflow}px)`, offset: (REST_MS * 2 + trip) / total },
          { transform: 'translateX(0)', offset: 1 },
        ],
        { duration: total, iterations: Infinity },
      )
      if (!seen || document.hidden) animation.pause()
    }

    const look = () => {
      if (!animation) return
      if (seen && !document.hidden) animation.play()
      else animation.pause()
    }

    settle()
    const resized = new ResizeObserver(settle)
    resized.observe(outer)
    const visible = new IntersectionObserver((entries) => {
      seen = entries[entries.length - 1]?.isIntersecting ?? true
      look()
    })
    visible.observe(outer)
    document.addEventListener('visibilitychange', look)
    return () => {
      resized.disconnect()
      visible.disconnect()
      document.removeEventListener('visibilitychange', look)
      animation?.cancel()
    }
  }, [watch])

  return (
    <span ref={box} className={className ? `lite-marquee ${className}` : 'lite-marquee'} data-scroll="false">
      <span ref={line} className="lite-marquee-line">
        {children}
      </span>
    </span>
  )
}
