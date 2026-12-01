import { describe, expect, it } from 'vitest'
import {
  homeButtonTarget,
  INITIAL_NAVIGATION,
  navigate,
  type NavigationState,
  RECENTS_LIMIT,
  routeKey,
  sidebarApps,
} from './navigation'
import { APP_IDS } from './apps'

describe('navigate', () => {
  it('opens an app and moves it to the front of the recents', () => {
    const state = navigate(INITIAL_NAVIGATION, { type: 'openApp', app: 'youtube' })
    expect(state.route).toEqual({ kind: 'app', app: 'youtube' })
    expect(state.recents).toEqual(['youtube', 'music', 'spotify', 'youtubeMusic'])
  })

  it('adds a new app to the recents, keeping every app used', () => {
    const state = navigate(INITIAL_NAVIGATION, { type: 'openApp', app: 'settings' })
    expect(state.recents).toEqual(['settings', 'music', 'youtube', 'spotify', 'youtubeMusic'])
    expect(RECENTS_LIMIT).toBe(APP_IDS.length)
  })

  it('takes the Home button from an app back to where the app was opened from', () => {
    const fromHome = navigate(
      { ...INITIAL_NAVIGATION, route: { kind: 'home' }, base: 'home' },
      {
        type: 'openApp',
        app: 'music',
      },
    )
    expect(homeButtonTarget(fromHome)).toBe('home')
    expect(navigate(fromHome, { type: 'pressHome' }).route).toEqual({ kind: 'home' })

    const fromDashboard = navigate(INITIAL_NAVIGATION, { type: 'openApp', app: 'music' })
    expect(homeButtonTarget(fromDashboard)).toBe('dashboard')
    expect(navigate(fromDashboard, { type: 'pressHome' }).route).toEqual({ kind: 'dashboard' })
  })

  it('remembers the last of Home and Dashboard across apps', () => {
    const home = navigate(INITIAL_NAVIGATION, { type: 'pressHome' })
    const inApp = navigate(navigate(home, { type: 'openApp', app: 'youtube' }), { type: 'openApp', app: 'music' })
    expect(homeButtonTarget(inApp)).toBe('home')
  })

  it('toggles the Home button between Home and Dashboard', () => {
    const home: NavigationState = { ...INITIAL_NAVIGATION, route: { kind: 'home' }, base: 'home' }
    expect(homeButtonTarget(home)).toBe('dashboard')
    const dashboard = navigate(home, { type: 'pressHome' })
    expect(dashboard.route).toEqual({ kind: 'dashboard' })
    expect(dashboard.base).toBe('dashboard')
    expect(homeButtonTarget(dashboard)).toBe('home')
    expect(navigate(dashboard, { type: 'pressHome' }).route).toEqual({ kind: 'home' })
  })

  it('does not touch the recents when navigating between Home and Dashboard', () => {
    const state = navigate(INITIAL_NAVIGATION, { type: 'pressHome' })
    expect(state.recents).toBe(INITIAL_NAVIGATION.recents)
  })

  it('shows the Dashboard', () => {
    const inApp: NavigationState = { ...INITIAL_NAVIGATION, route: { kind: 'app', app: 'youtube' } }
    expect(navigate(inApp, { type: 'showDashboard' }).route).toEqual({ kind: 'dashboard' })
    // Home itself, whether from an app or from Home (where the Home button would go to the Dashboard).
    expect(navigate(inApp, { type: 'showHome' }).route).toEqual({ kind: 'home' })
    const home = navigate(inApp, { type: 'showHome' })
    expect(navigate(home, { type: 'showHome' })).toEqual(home)
  })
})

describe('sidebarApps', () => {
  it('shows the recently opened apps, newest first', () => {
    expect(sidebarApps(['youtube', 'spotify', 'music', 'settings'], 3)).toEqual(['youtube', 'spotify', 'music'])
    expect(sidebarApps(['settings', 'safari', 'spotify'], 2)).toEqual(['settings', 'safari'])
  })

  it('shows only as many as the screen has room for, and never more than four', () => {
    expect(sidebarApps(['spotify', 'music', 'youtube'], 1)).toEqual(['spotify'])
    expect(sidebarApps(['spotify', 'music', 'youtube', 'settings', 'safari', 'youtubeMusic'], 9)).toHaveLength(4)
    expect(sidebarApps(['spotify'], 0)).toEqual([])
  })

  it('leaves out an app this release does not have, and an app listed twice', () => {
    expect(sidebarApps(['podcasts', 'spotify', 'spotify', 'music'], 3)).toEqual(['spotify', 'music'])
  })

  it('puts an app first as it is opened, the others following in the order they were left', () => {
    let state = navigate(INITIAL_NAVIGATION, { type: 'openApp', app: 'youtubeMusic' })
    for (const app of ['settings', 'youtube', 'safari'] as const) state = navigate(state, { type: 'openApp', app })
    expect(sidebarApps(state.recents, 3)).toEqual(['safari', 'youtube', 'settings'])
    state = navigate(state, { type: 'openApp', app: 'settings' })
    expect(sidebarApps(state.recents, 3)).toEqual(['settings', 'safari', 'youtube'])
  })
})

describe('routeKey', () => {
  it('is distinct per route', () => {
    expect(routeKey({ kind: 'home' })).toBe('home')
    expect(routeKey({ kind: 'dashboard' })).toBe('dashboard')
    expect(routeKey({ kind: 'app', app: 'youtube' })).toBe('app:youtube')
  })
})
