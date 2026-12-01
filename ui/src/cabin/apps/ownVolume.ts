import { useCabin } from '../state/store'
import { useAppleMusic } from './music/appleMusic'
import { usePlayer } from './player/player'
import { useSpotify } from './spotify/spotify'
import { useYouTubeMusic } from './youtubeMusic/youtubeMusic'

/**
 * Whether a music app's own volume slider is on the screen now: its Now Playing is open, and has the slider (Spotify's
 * is in its Queue & Jam sheet; Apple Music's and Spotify's only when the volume is known). The volume the steering
 * wheel's keys set is then shown by the slider, moving, and the volume pill at the top of the screen would only cover
 * it (CabinApp's `followKeybinds`).
 */
export function ownVolumeShowing(): boolean {
  const { route } = useCabin.getState().navigation
  if (route.kind !== 'app') return false
  switch (route.app) {
    case 'spotify': {
      const { nowPlaying, sheet, playback } = useSpotify.getState()
      return nowPlaying && sheet && playback !== null && playback.volume !== null
    }
    case 'music': {
      const { nowPlaying, playback } = useAppleMusic.getState()
      return nowPlaying && playback !== null && playback.volume !== null
    }
    case 'youtubeMusic':
      return useYouTubeMusic.getState().nowPlaying
    case 'player':
      return usePlayer.getState().nowPlaying
    default:
      return false
  }
}
