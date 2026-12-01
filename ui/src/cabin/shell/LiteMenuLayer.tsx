import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { closeMenu, useContextMenu } from './liteMenu'
import './liteMenu.css'

/** The room kept between a menu and the edge of the screen, in the screen's own units. */
const MARGIN = 24

/**
 * The open context menu (shell/contextMenu.ts), over the screen. WestPlay Lite's own: plain solid colours, no blur
 * and no animation but a short fade, so it costs the weak graphics card almost nothing. It is placed at the press
 * (in the screen's own units, whatever its scale) and moved back inside if it would spill, and it closes on a press
 * outside it, on Escape, and on what it does.
 */
export function LiteMenuLayer() {
  const menu = useContextMenu((state) => state.menu)
  const toast = useContextMenu((state) => state.toast)
  const layer = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)

  useLayoutEffect(() => {
    if (!menu || !layer.current || !box.current) {
      setAt(null)
      return
    }
    const area = layer.current.getBoundingClientRect()
    // The screen's own units: the area may be scaled (the CarPlay area fits the window).
    const scale = area.width / (layer.current.offsetWidth || area.width) || 1
    const width = box.current.offsetWidth
    const height = box.current.offsetHeight
    const room = { width: layer.current.offsetWidth, height: layer.current.offsetHeight }
    const x = (menu.x - area.left) / scale
    const y = (menu.y - area.top) / scale
    setAt({
      left: Math.max(MARGIN, Math.min(x, room.width - width - MARGIN)),
      top: Math.max(MARGIN, Math.min(y, room.height - height - MARGIN)),
    })
  }, [menu])

  useEffect(() => {
    if (!menu) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  if (!menu)
    return toast ? (
      <div key={toast.id} className="lite-toast" role="status">
        {toast.text}
      </div>
    ) : null
  return (
    <div
      ref={layer}
      className="lite-menu-layer"
      // A press anywhere but the menu closes it (and is not passed on).
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault()
          closeMenu()
        }
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        closeMenu()
      }}
    >
      <div
        ref={box}
        className="lite-menu"
        role="menu"
        style={at ? { left: at.left, top: at.top } : { left: 0, top: 0, visibility: 'hidden' }}
      >
        {menu.title && <div className="lite-menu-title">{menu.title}</div>}
        {menu.items.map((item, index) => (
          <div key={`${index}:${item.label}`}>
            {item.separator && <div className="lite-menu-rule" role="separator" />}
            <button
              type="button"
              role="menuitem"
              className="lite-menu-item"
              disabled={item.disabled}
              onClick={() => {
                closeMenu()
                item.onSelect()
              }}
            >
              <span className="lite-menu-icon" aria-hidden>
                {item.icon ?? ''}
              </span>
              <span className="lite-menu-label">{item.label}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
