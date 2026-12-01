import type { MenuItem } from '../../shell/liteMenu'
import { lite } from '../../state/liteWords'
import {
  type AppleMusicTrack,
  addToLibrary,
  addToQueue,
  openAlbum,
  openArtist,
  toggleFavorite,
  useAppleMusic,
} from './appleMusic'

/**
 * The context menu of an Apple Music song (WestPlay Lite): Play Next and Play Later (Apple's own: the queue), favourite
 * it, add it to the Library, go to its artist or album. `words` are the cab's own, in its language.
 */
export function trackMenuItems(
  track: AppleMusicTrack,
  favorite: boolean,
  words: { favorited: string; unfavorited: string; added: string },
): MenuItem[] {
  const leaveNowPlaying = () => useAppleMusic.setState({ nowPlaying: false, queue: false })
  const items: MenuItem[] = [
    { icon: '⤓', label: lite.playNext, onSelect: () => addToQueue(track.id, true) },
    { icon: '＋', label: lite.addToQueue, onSelect: () => addToQueue(track.id, false) },
    {
      icon: favorite ? '★' : '☆',
      label: favorite ? lite.unfavorite : lite.favorite,
      separator: true,
      onSelect: () => toggleFavorite(track, favorite, { on: words.favorited, off: words.unfavorited }),
    },
    { icon: '♫', label: lite.addToLibrary, onSelect: () => addToLibrary(track.id, { added: words.added }) },
  ]
  if (track.artistId) {
    const artistId = track.artistId
    items.push({
      icon: '☺',
      label: lite.goToArtist,
      separator: true,
      onSelect: () => {
        leaveNowPlaying()
        openArtist(artistId, track.artist)
      },
    })
  }
  if (track.albumId) {
    items.push({
      icon: '◉',
      label: lite.goToAlbum,
      separator: !track.artistId,
      onSelect: () => {
        leaveNowPlaying()
        openAlbum(track)
      },
    })
  }
  return items
}
