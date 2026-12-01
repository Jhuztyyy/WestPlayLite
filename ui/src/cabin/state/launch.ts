import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { create } from 'zustand'
import type { AppId } from './apps'
import type { Route } from './navigation'

/**
 * App launch and close animations, like iOS: an app grows out of the icon that opened it and shrinks back
 * into its Home icon when it closes. Built on the View Transitions API: the browser snapshots the screen
 * before and after a navigation and animates between them; elements that carry the same transition name in
 * both snapshots morph into each other (the icon into the app window, or back). The motion is in
 * shell/transitions.css.
 */

/** Where the player clicked to open an app. */
export type LaunchOrigin = 'home' | 'sidebar'

/** An app window animating between an icon and its full size. */
export interface Launch {
  app: AppId
  /** The icon it grows out of (`open`) or shrinks into (`close`). */
  origin: LaunchOrigin
  direction: 'open' | 'close'
}

/** What a navigation animates; `null` for a plain crossfade (Home and Dashboard, for one). */
export function launchFor(before: Route, after: Route, origin: LaunchOrigin | null): Launch | null {
  if (after.kind === 'app' && origin !== null && !(before.kind === 'app' && before.app === after.app)) {
    return { app: after.app, origin, direction: 'open' }
  }
  // Closing to Home, the app shrinks into its Home icon; to the Dashboard, into its sidebar icon.
  if (before.kind === 'app' && after.kind !== 'app') {
    return { app: before.app, origin: after.kind === 'home' ? 'home' : 'sidebar', direction: 'close' }
  }
  return null
}

/**
 * The kind of screen change, for its motion (`html[data-transition]` in shell/transitions.css): an app
 * opening or closing, or a crossfade. (Home and the Dashboard trade places without one: CabinApp's
 * `Screens`.)
 */
export type TransitionKind = 'open' | 'close' | 'switch'

export function transitionKind(launch: Launch | null): TransitionKind {
  return launch?.direction ?? 'switch'
}

/**
 * WestPlay Lite's own open and close motion (replaces the View Transition above for the screen: that takes a picture
 * of the whole screen twice, which a weak GPU turns into a second of nothing). The app window alone scales and
 * fades (opacity and transform only, so the graphics card does it without the page's help, 200 ms in, 160 ms
 * out), from where the player pressed. Nothing else on the screen is touched or snapshotted. The apps themselves
 * are built after it ends (AppScreen's launch copy: `whenTransitionEnds`), so the page isn't busy while it runs.
 */
export type SlotMotion = 'open' | 'close'

/** How long each takes, ms. Must match --lite-open-duration and --lite-close-duration in shell/transitions.css. */
export const OPEN_MS = 200
export const CLOSE_MS = 160

/** The motion a change of screen has: an app opening (from Home, the Dashboard or another app), or closing. */
export function motionFor(before: Route, after: Route): SlotMotion | null {
  if (after.kind === 'app' && !(before.kind === 'app' && before.app === after.app)) return 'open'
  if (before.kind === 'app' && after.kind !== 'app') return 'close'
  return null
}

/** Whether the screen moves at all: not when the player asked the system for less motion, or turned it off
 * here (`localStorage.westplayMotion = '0'` in the cab's console). */
export function lightMotion(): boolean {
  try {
    if (window.localStorage.getItem('westplayMotion') === '0') return false
    return !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  } catch {
    return true
  }
}

/** When the motion now running ends (`performance.now()`), for `whenTransitionEnds`. */
let settleAt = 0

/** A motion of `ms` has begun: what waits for the screen to settle waits for it. */
export function beginSettle(ms: number): void {
  settleAt = performance.now() + ms
}

/** Where the player last pressed, in page pixels: the app opens from there and closes towards it. */
let pressed: { x: number; y: number } | null = null

/** Follows presses (one cheap listener, no layout): returns the function that stops it. */
export function trackPointer(): () => void {
  const note = (event: PointerEvent | MouseEvent) => {
    pressed = { x: event.clientX, y: event.clientY }
  }
  window.addEventListener('pointerdown', note, { capture: true, passive: true })
  window.addEventListener('mousedown', note, { capture: true, passive: true })
  return () => {
    window.removeEventListener('pointerdown', note, { capture: true })
    window.removeEventListener('mousedown', note, { capture: true })
  }
}

/** The CSS `transform-origin` for a window in `slot`: the press as a share of the slot (so it holds under the
 * CarPlay area's own scale), kept inside it; the centre when nothing was pressed (a key, the game's button). */
export function originIn(slot: HTMLElement): string {
  const box = slot.getBoundingClientRect()
  if (!pressed || box.width === 0 || box.height === 0) return '50% 50%'
  const share = (value: number) => Math.min(100, Math.max(0, value))
  const x = share(((pressed.x - box.left) / box.width) * 100)
  const y = share(((pressed.y - box.top) / box.height) * 100)
  return `${x.toFixed(1)}% ${y.toFixed(1)}%`
}

/** The transition name shared by the morphing icon and app window. */
const APP_WINDOW = 'app-window'

/** An element that can take part in a launch: an app's icon (on Home or in the sidebar), or its window. */
export type LaunchRole = { kind: 'icon'; origin: LaunchOrigin } | { kind: 'window' }

interface LaunchState {
  launch: Launch | null
  /** Which snapshot is being prepared: before the navigation (`from`) or after it (`to`). */
  phase: 'from' | 'to'
}

const useLaunch = create<LaunchState>()(() => ({ launch: null, phase: 'from' }))

/**
 * Whether this element is the morphing one in the snapshot being prepared. Opening, the icon is it before
 * the navigation and the window after; closing, the other way round. Only one element may carry a name in
 * each snapshot.
 */
export function carriesLaunch(state: LaunchState, app: AppId, role: LaunchRole): boolean {
  const { launch, phase } = state
  if (!launch || launch.app !== app) return false
  const iconPhase = launch.direction === 'open' ? 'from' : 'to'
  if (role.kind === 'icon') return role.origin === launch.origin && phase === iconPhase
  return phase !== iconPhase
}

/** Whether this element is the morphing one in the snapshot being prepared (see `carriesLaunch`). */
export function useCarriesLaunch(app: AppId, role: LaunchRole): boolean {
  return useLaunch((state) => carriesLaunch(state, app, role))
}

/** Style for an icon or app window: the shared transition name while it takes part in a launch. */
export function useLaunchStyle(app: AppId, role: LaunchRole): CSSProperties | undefined {
  return useCarriesLaunch(app, role) ? LAUNCH_STYLE : undefined
}

/** What the morphing element wears. */
export const LAUNCH_STYLE: CSSProperties = { viewTransitionName: APP_WINDOW }

/** Corner radius of the icon an app grows out of or shrinks into (Home icons are bigger). */
const ICON_RADIUS: Record<LaunchOrigin, string> = { home: '31px', sidebar: '17px' }

let running: ViewTransition | null = null

/**
 * Calls `next` once no screen change is animating any more: a running one is finished at once (it jumps to
 * its end), and `next` runs after its navigation has been applied, so it sees the current screen. Several
 * calls run in order.
 */
export function afterRunningTransition(next: () => void): void {
  if (!running) {
    next()
    return
  }
  running.skipTransition()
  running.updateCallbackDone.catch(() => {}).finally(next)
}

/** WestPlay Lite: no View Transitions. One takes a picture of the whole screen and animates two of them, which a
 * weak GPU does in a second of nothing on the truck's screen. The screen's own, lighter motion above takes its
 * place (opacity and transform of the app window alone, done by CabinApp's `Screens`). */
const INSTANT = true

/** Calls `next` once the screen change animating now (if any) has finished, without hurrying it. */
export function whenTransitionEnds(next: () => void): void {
  if (!running) {
    const wait = settleAt - performance.now()
    if (wait <= 0) next()
    else setTimeout(next, wait)
    return
  }
  running.finished.catch(() => {}).finally(next)
}

/**
 * Runs `update` (a navigation) as an animated transition. `update` must change the screen
 * synchronously. Without View Transitions support it just runs. Start it from `afterRunningTransition`, so
 * it begins from the current screen.
 */
export function animateNavigation(launch: Launch | null, update: () => void): void {
  if (INSTANT || typeof document.startViewTransition !== 'function') {
    update()
    return
  }
  running?.skipTransition()

  const root = document.documentElement
  flushSync(() => useLaunch.setState({ launch, phase: 'from' }))
  root.dataset.transition = transitionKind(launch)
  if (launch) root.style.setProperty('--launch-icon-radius', ICON_RADIUS[launch.origin])
  if (launch?.direction === 'close' && launch.origin === 'sidebar') intoSidebar(root)

  const transition = document.startViewTransition(() =>
    flushSync(() => {
      useLaunch.setState({ phase: 'to' })
      update()
    }),
  )
  running = transition
  transition.finished.finally(() => {
    if (running !== transition) return
    running = null
    delete root.dataset.transition
    delete root.dataset.intoSidebar
    root.style.removeProperty('--launch-icon-radius')
    root.style.removeProperty('--launch-window-cut')
    useLaunch.setState({ launch: null, phase: 'from' })
  })
}

/**
 * Closing into a sidebar icon, the window shrinks over the sidebar (shell/transitions.css), so it lands on
 * its icon in front, never behind the glass. App windows reach behind the sidebar, so that strip of it is
 * cut off (`--launch-window-cut`, a share of its width): at full size it doesn't cover the sidebar, only
 * what was beside it shows. Measured on the screen as it is before the change.
 */
function intoSidebar(root: HTMLElement): void {
  // The app showing (a slot put away is none).
  const app = document.querySelector('.screen-slot:not(.away) .screen.app-window')?.getBoundingClientRect()
  const sidebar = document.querySelector('.sidebar')?.getBoundingClientRect()
  if (!app || !sidebar || app.width === 0) return
  const cut = Math.min(0.5, Math.max(0, (sidebar.right - app.left) / app.width))
  root.dataset.intoSidebar = ''
  root.style.setProperty('--launch-window-cut', `${(cut * 100).toFixed(2)}%`)
}

/**
 * Runs `update` (a change of appearance) as one crossfade of the whole screen, the way iOS changes it: every
 * colour, the map and the wallpaper fade together, on Apple's curve (shell/transitions.css). A screen
 * change already animating keeps going, and the appearance just changes under it.
 */
export function animateAppearance(update: () => void): void {
  const root = document.documentElement
  if (
    INSTANT ||
    typeof document.startViewTransition !== 'function' ||
    (running && root.dataset.transition !== 'appearance')
  ) {
    update()
    return
  }
  running?.skipTransition()

  root.dataset.transition = 'appearance'
  const transition = document.startViewTransition(() => flushSync(update))
  running = transition
  transition.finished.finally(() => {
    if (running !== transition) return
    running = null
    delete root.dataset.transition
  })
}
