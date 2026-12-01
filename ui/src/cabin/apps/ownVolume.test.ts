import { describe, expect, it, vi } from 'vitest'

/** The stores, loaded fresh in a page-less environment (as the other store tests do). */
async function stores() {
  vi.resetModules()
  vi.stubGlobal('window', {})
  vi.stubGlobal('location', { search: '' })
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  })
  const [{ ownVolumeShowing }, { useCabin }, { usePlayer }, { useYouTubeMusic }, { useSpotify }] = await Promise.all([
    import('./ownVolume'),
    import('../state/store'),
    import('./player/player'),
    import('./youtubeMusic/youtubeMusic'),
    import('./spotify/spotify'),
  ])
  return { ownVolumeShowing, useCabin, usePlayer, useYouTubeMusic, useSpotify }
}

describe('ownVolumeShowing', () => {
  it('is false away from an app, so the keys show the volume pill', async () => {
    const { ownVolumeShowing, usePlayer } = await stores()
    usePlayer.setState({ nowPlaying: true })
    expect(ownVolumeShowing()).toBe(false)
  })

  it('is true in an app whose Now Playing is open and has the volume slider', async () => {
    const { ownVolumeShowing, useCabin, usePlayer, useYouTubeMusic } = await stores()
    useCabin.getState().navigate({ type: 'openApp', app: 'player' })
    expect(ownVolumeShowing()).toBe(false)
    usePlayer.setState({ nowPlaying: true })
    expect(ownVolumeShowing()).toBe(true)
    useCabin.getState().navigate({ type: 'openApp', app: 'youtubeMusic' })
    expect(ownVolumeShowing()).toBe(false)
    useYouTubeMusic.setState({ nowPlaying: true })
    expect(ownVolumeShowing()).toBe(true)
  })

  it('needs Spotify’s Queue & Jam sheet, where its slider is', async () => {
    const { ownVolumeShowing, useCabin, useSpotify } = await stores()
    useCabin.getState().navigate({ type: 'openApp', app: 'spotify' })
    useSpotify.setState({ nowPlaying: true, sheet: false })
    expect(ownVolumeShowing()).toBe(false)
  })
})
