import type { PointerEvent, MouseEvent } from 'react'
import { create } from 'zustand'
import type { YouTubeVideo } from '../../../shared/host'

/** The video a menu is open on (VideoMenu.tsx), and where it opened. */
export const useVideoMenu = create<{ video: YouTubeVideo | null; x: number; y: number }>()(() => ({
  video: null,
  x: 0,
  y: 0,
}))

export function closeVideoMenu(): void {
  useVideoMenu.setState({ video: null })
}

const HOLD_MS = 550
let timer: ReturnType<typeof setTimeout> | undefined
let openedAt = 0

/** Whether a menu opened an instant ago: the press that opened it must not also play the video. */
export function menuJustOpened(): boolean {
  return performance.now() - openedAt < 600
}

/**
 * A video's menu, opened by a long press (the truck's screen has touch and a mouse alike) or a right click: the
 * handlers to spread on whatever shows the video.
 */
export function videoMenu(video: YouTubeVideo) {
  const open = (x: number, y: number) => {
    openedAt = performance.now()
    useVideoMenu.setState({ video, x, y })
  }
  const cancel = () => clearTimeout(timer)
  return {
    onContextMenu: (event: MouseEvent) => {
      event.preventDefault()
      open(event.clientX, event.clientY)
    },
    onPointerDown: (event: PointerEvent) => {
      cancel()
      const { clientX, clientY } = event
      timer = setTimeout(() => open(clientX, clientY), HOLD_MS)
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
  }
}
