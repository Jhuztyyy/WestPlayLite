import type { MenuItem } from '../../shell/liteMenu'
import { lite } from '../../state/liteWords'
import { addToQueue, openView, showSheet, type SpotifyTrack, toggleSaved, useSpotify } from './spotify'

/**
 * The context menu of a Spotify song (WestPlay Lite): add it to the queue, like it (or take it out of Liked Songs),
 * go to its artist or its album, and the Queue & Jam sheet. `words` are the cab's own "Added to Liked Songs." and
 * "Removed…", in its language.
 */
export function trackMenuItems(
  track: SpotifyTrack,
  saved: boolean,
  words: { added: string; removed: string },
): MenuItem[] {
  const leaveNowPlaying = () => useSpotify.setState({ nowPlaying: false, sheet: false })
  const artist = track.artists[0]
  return [
    { icon: '＋', label: lite.addToQueue, onSelect: () => addToQueue(track) },
    {
      icon: saved ? '✓' : '♡',
      label: saved ? lite.removeFromLiked : lite.addToLiked,
      onSelect: () => toggleSaved(track.uri, saved, words),
    },
    ...(artist
      ? [
          {
            icon: '☺',
            label: lite.goToArtist,
            separator: true,
            onSelect: () => {
              leaveNowPlaying()
              openView({ kind: 'artist', uri: artist.uri })
            },
          },
        ]
      : []),
    {
      icon: '◉',
      label: lite.goToAlbum,
      separator: !artist,
      onSelect: () => {
        leaveNowPlaying()
        openView({ kind: 'collection', uri: track.album.uri })
      },
    },
    {
      icon: '♫',
      label: lite.queueAndJam,
      separator: true,
      onSelect: () => {
        useSpotify.setState({ nowPlaying: true })
        showSheet(true)
      },
    },
  ]
}
