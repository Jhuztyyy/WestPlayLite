import { useEffect, useRef } from 'react'
import './liteBackdrop.css'

/** The size the cover is shrunk to: its colours, nothing else (16:9, as the screen; CarPlay's frost is this soft). */
const WIDTH = 16
const HEIGHT = 9

/**
 * The frosted backdrop of CarPlay's Now Playing (WestPlay Lite's): the cover shrunk to 16 by 9 pixels on a canvas and
 * stretched over the screen, which is a blur by itself (the browser smooths the stretch), softened with a short one on
 * top. It costs one tiny drawing per song and is a still picture after it: nothing is blurred at full size, nothing
 * moves, nothing is drawn again (a full-size blur of the cover costs a weak graphics card a lot, at every song).
 * Without a cover, or before it arrives, the song's own flat colour shows (the parent's background).
 */
export function LiteBackdrop({ src }: { src: string | null | undefined }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    if (!element || !src) return
    let live = true
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      const context = element.getContext('2d')
      if (!live || !context) return
      context.imageSmoothingQuality = 'high'
      try {
        context.drawImage(image, 0, 0, WIDTH, HEIGHT)
        element.dataset.ready = 'true'
      } catch {
        // A picture that won't draw: the flat colour stays.
      }
    }
    image.src = src
    return () => {
      live = false
      image.onload = null
      if (element) delete element.dataset.ready
    }
  }, [src])
  return <canvas ref={canvas} className="lite-backdrop" width={WIDTH} height={HEIGHT} aria-hidden />
}
