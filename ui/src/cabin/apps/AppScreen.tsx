import { lazy, startTransition, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAppIcon } from '../state/hooks'
import { type AppId, APPS } from '../state/apps'
import { useLaunchStyle, whenTransitionEnds } from '../state/launch'
import { useLanguage, useText } from '../state/text'
import { isCopied, noteOpened, openedBefore, saveCopy, savedCopy } from './launchCopies'
import './apps.css'

/**
 * WestPlay Lite: each app is its own piece of the page's script and style, loaded the first time it is opened (or
 * before, once the screen has settled: `preloadApps`). The page used to read, compile and style all seven at
 * start, which is the weak processor's first seconds in the game, for apps that may never be opened.
 */
const loaders = {
  music: () => import('./music/MusicApp').then((m) => ({ default: m.MusicApp })),
  youtube: () => import('./youtube/YouTubeApp').then((m) => ({ default: m.YouTubeApp })),
  spotify: () => import('./spotify/SpotifyApp').then((m) => ({ default: m.SpotifyApp })),
  youtubeMusic: () => import('./youtubeMusic/YouTubeMusicApp').then((m) => ({ default: m.YouTubeMusicApp })),
  settings: () => import('./settings/SettingsApp').then((m) => ({ default: m.SettingsApp })),
  player: () => import('./player/PlayerApp').then((m) => ({ default: m.PlayerApp })),
  safari: () => import('./safari/SafariApp').then((m) => ({ default: m.SafariApp })),
}
const MusicApp = lazy(loaders.music)
const YouTubeApp = lazy(loaders.youtube)
const SpotifyApp = lazy(loaders.spotify)
const YouTubeMusicApp = lazy(loaders.youtubeMusic)
const SettingsApp = lazy(loaders.settings)
const PlayerApp = lazy(loaders.player)
const SafariApp = lazy(loaders.safari)

/**
 * Loads the apps one at a time while the page is idle (a few seconds after it starts, then one every moment it has
 * nothing to do), so an app is there when it's opened. Returns the function that stops it. The order is the likeliest
 * first; one that fails to load is tried again when it's opened.
 */
export function preloadApps(): () => void {
  const order = ['spotify', 'music', 'youtube', 'youtubeMusic', 'settings', 'player', 'safari'] as const
  let index = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const next = () => {
    if (index >= order.length) return
    const load = loaders[order[index++]]
    const run = () =>
      void load()
        .catch(() => {})
        .finally(() => (timer = setTimeout(next, 600)))
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 3000 })
    else run()
  }
  timer = setTimeout(next, 6000)
  return () => clearTimeout(timer)
}

/**
 * An open app: its window, which grows out of the icon that opened it and shrinks back into its Home icon
 * (state/launch.ts). Like CarPlay's, app windows are opaque: the wallpaper belongs to Home and the
 * Dashboard. Each app replaces its placeholder as it is built (M4-M6).
 *
 * A heavy app the player opens for the first time since the page loaded (apps/launchCopies.ts) first shows
 * its saved launch copy, static: the window
 * grows out of the icon with that, nothing to build in the frame it starts. Once the window has opened, the
 * real app is built (in slices) and takes the copy's place; its first frame, as the player sees it (signed
 * in or not, their language and appearance), is saved as the copy for the next opening.
 */
export function AppScreen({ app }: { app: AppId }) {
  const launch = useLaunchStyle(app, { kind: 'window' })
  const language = useLanguage()
  // Its first opening since the page loaded: the cold one, through the copy.
  const [first] = useState(() => isCopied(app) && !openedBefore(app))
  const [copy] = useState(() => (first ? savedCopy(app, language) : null))
  const [live, setLive] = useState(copy === null)
  // The real app's first frame at a first opening (cold: its own loading looks, signed in or not), saved as
  // the next first opening's copy, before it's drawn: what's saved is what replaces the copy. (A copy built
  // apart showed the signed-out app; one saved at a later opening held its content: owner 2026-10-21.)
  const appWindow = useRef<HTMLDivElement>(null)
  const saved = useRef(false)
  useLayoutEffect(() => {
    if (!live || saved.current || !first) return
    saved.current = true
    noteOpened(app)
    const markup = appWindow.current?.innerHTML
    if (markup) saveCopy(app, language, markup)
  }, [live, first, app, language])
  useEffect(() => {
    if (live) return
    let gone = false
    whenTransitionEnds(() => {
      if (!gone) startTransition(() => setLive(true))
    })
    return () => {
      gone = true
    }
  }, [live])
  if (!live && copy !== null) {
    // The copy: markup this page saved from its own app, shown as it was (no script in it).
    return (
      <div ref={appWindow} className="screen app-window" style={launch} dangerouslySetInnerHTML={{ __html: copy }} />
    )
  }
  return (
    <div ref={appWindow} className="screen app-window" style={launch}>
      {/* Nothing while an app that hasn't loaded yet does (a moment, from the game's own files). */}
      <Suspense fallback={null}>
        <AppContent app={app} />
      </Suspense>
    </div>
  )
}

function AppContent({ app }: { app: AppId }) {
  switch (app) {
    case 'music':
      return <MusicApp />
    case 'youtube':
      return <YouTubeApp />
    case 'spotify':
      return <SpotifyApp />
    case 'youtubeMusic':
      return <YouTubeMusicApp />
    case 'settings':
      return <SettingsApp />
    case 'player':
      return <PlayerApp />
    case 'safari':
      return <SafariApp />
    default:
      return <NotBuiltYet app={app} />
  }
}

/**
 * An app not built yet (Phone, Messages: owner 2026-11-03, "this app is not ready yet"): its icon, its name and
 * that it isn't ready. Deliberately plain.
 */
function NotBuiltYet({ app }: { app: AppId }) {
  const text = useText()
  const icon = useAppIcon(APPS[app].icon)
  return (
    <section className="app-panel not-built" aria-label={text.apps[app]}>
      <img src={icon} alt="" />
      <div className="name">{text.apps[app]}</div>
      <div className="note">{text.notBuiltYet}</div>
    </section>
  )
}
