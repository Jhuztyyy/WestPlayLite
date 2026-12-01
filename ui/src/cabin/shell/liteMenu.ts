import { type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent, useRef } from 'react'
import { create } from 'zustand'

/** One line of a context menu. */
export interface MenuItem {
  label: string
  /** A small picture before the label (an emoji or a glyph character), if it has one. */
  icon?: string
  onSelect: () => void
  disabled?: boolean
  /** A line under it, a rule between groups. */
  separator?: boolean
}

interface ContextMenuState {
  /** A short line over the screen ("Saved to Watch later."), for the apps with no toast of their own. */
  toast: { text: string; id: number } | null
  /** The open menu: where it was asked for (page pixels) and its lines. */
  menu: { x: number; y: number; title: string | null; items: MenuItem[] } | null
}

export const useContextMenu = create<ContextMenuState>()(() => ({ menu: null, toast: null }))

/** Opens a menu at a point (page pixels): the layer (ContextMenu.tsx) puts it where it fits. */
export function openMenu(x: number, y: number, items: MenuItem[], title: string | null = null): void {
  const shown = items.filter((item) => item.label)
  if (shown.length === 0) return
  useContextMenu.setState({ menu: { x, y, title, items: shown } })
}

export function closeMenu(): void {
  if (useContextMenu.getState().menu) useContextMenu.setState({ menu: null })
}

/** How long a press must last to open the menu, as a long press does on a touch screen. */
const LONG_PRESS_MS = 520
/** How far a press may move and still be a press (page pixels). */
const SLOP = 10

/**
 * What makes a menu open on something: a right click, or a long press (the cab's cursor is a mouse, and a touch
 * screen's finger a long press). Spread the result on the element. The click that ends a long press is eaten, so
 * it doesn't also press what the menu is about.
 */
export function useMenuTrigger(items: () => MenuItem[], title?: string) {
  const press = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null)
  const opened = useRef(false)

  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  return {
    onContextMenu: (event: ReactMouseEvent) => {
      event.preventDefault()
      event.stopPropagation()
      cancel()
      openMenu(event.clientX, event.clientY, items(), title ?? null)
    },
    onPointerDown: (event: ReactPointerEvent) => {
      opened.current = false
      // Only a finger or a pen long-presses; a mouse has its right button.
      if (event.pointerType === 'mouse' || event.button !== 0) return
      cancel()
      const { clientX: x, clientY: y } = event
      press.current = {
        x,
        y,
        timer: setTimeout(() => {
          press.current = null
          opened.current = true
          openMenu(x, y, items(), title ?? null)
        }, LONG_PRESS_MS),
      }
    },
    onPointerMove: (event: ReactPointerEvent) => {
      const start = press.current
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onClickCapture: (event: ReactMouseEvent) => {
      if (!opened.current) return
      opened.current = false
      event.preventDefault()
      event.stopPropagation()
    },
  }
}

let toastId = 0
let toastTimer: ReturnType<typeof setTimeout> | undefined

/** A line over the screen for a moment. */
export function showLiteToast(text: string): void {
  clearTimeout(toastTimer)
  useContextMenu.setState({ toast: { text, id: ++toastId } })
  toastTimer = setTimeout(() => useContextMenu.setState({ toast: null }), 2400)
}
