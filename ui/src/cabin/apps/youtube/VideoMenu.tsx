import { addToQueue, play, toggleWatchLater, useYouTube } from './youtube'
import { closeVideoMenu, useVideoMenu } from './menu'

/**
 * The menu of a video (long press or right click on it): play it, play it next, add it to the queue, keep it for
 * later. Over everything else, where it was pressed, kept inside the screen. English only, as WestPlay Lite's own
 * additions are.
 */
export function VideoMenu() {
  const { video, x, y } = useVideoMenu()
  const kept = useYouTube((store) => (video ? store.watchLater.some((v) => v.video === video.video) : false))
  const playing = useYouTube((store) => store.current?.video)
  if (!video) return null
  const choose = (action: () => void) => () => {
    action()
    closeVideoMenu()
  }
  const left = Math.max(8, Math.min(x, window.innerWidth - 248))
  const top = Math.max(8, Math.min(y, window.innerHeight - 232))
  return (
    <div className="yt-menu-backdrop" onClick={closeVideoMenu} onContextMenu={(event) => event.preventDefault()}>
      <div className="yt-menu" role="menu" style={{ left, top }} onClick={(event) => event.stopPropagation()}>
        <span className="yt-menu-title">{video.title}</span>
        <button type="button" role="menuitem" onClick={choose(() => play(video))}>
          Play now
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={playing === video.video}
          onClick={choose(() => addToQueue(video, true))}
        >
          Play next
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={playing === video.video}
          onClick={choose(() => addToQueue(video, false))}
        >
          Add to queue
        </button>
        <button type="button" role="menuitem" onClick={choose(() => toggleWatchLater(video))}>
          {kept ? 'Remove from Watch later' : 'Add to Watch later'}
        </button>
      </div>
    </div>
  )
}
