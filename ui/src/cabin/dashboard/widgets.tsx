import { useEffect, useState } from 'react'
import { clock } from '../apps/music/look'
import { VideoWidget } from '../apps/youtube/VideoWidget'
import {
  NextGlyph,
  NoteGlyph,
  PauseGlyph,
  PlayGlyph,
  PreviousGlyph,
  RepeatGlyph,
  RepeatOneGlyph,
  ShuffleGlyph,
} from '../apps/music/glyphs'
import {
  cycleRepeat as cycleRepeatSpotify,
  playOrPause,
  skip,
  toggleShuffle as toggleShuffleSpotify,
  useSpotify,
  useSpotifySource,
} from '../apps/spotify/spotify'
import {
  cycleRepeat as cycleRepeatAppleMusic,
  playOrPause as playOrPauseAppleMusic,
  skip as skipAppleMusic,
  toggleShuffle as toggleShuffleAppleMusic,
  useAppleMusic,
  useAppleMusicSource,
} from '../apps/music/appleMusic'
import {
  cycleRepeat as cycleRepeatYouTubeMusic,
  playOrPause as playOrPauseYouTubeMusic,
  skip as skipYouTubeMusic,
  toggleShuffle as toggleShuffleYouTubeMusic,
  useYouTubeMusic,
  useYouTubeMusicSource,
} from '../apps/youtubeMusic/youtubeMusic'
import {
  cycleRepeat as cycleRepeatPlayer,
  playOrPause as playOrPausePlayer,
  setShuffle as setShufflePlayer,
  skip as skipPlayer,
  usePlayer,
  usePlayerSource,
} from '../apps/player/player'
import type { MediaAction, MediaSource } from '../../shared/media'
import { go, useCabin } from '../state/store'
import { useText } from '../state/text'
import { LiteBackdrop } from '../shell/LiteBackdrop'
import { Marquee } from '../shell/LiteMarquee'
import { useNowPlaying } from './useNowPlaying'

/**
 * Now Playing: what plays, the video YouTube plays first (VideoWidget), then the Spotify app's music, then
 * Apple Music's (the Music app), then YouTube Music's, then Player's; nothing playing, what played last
 * (nowPlaying.ts); none of them with anything, Not Playing. Turned off in Settings, its room goes to the others.
 */
export function NowPlayingWidget() {
  const shown = useCabin((state) => state.dashboardWidgets.nowPlaying)
  const { showing, spotify, appleMusic, youtubeMusic, player } = useNowPlaying()
  return (
    <div className={`widget-slot${shown ? ' open' : ''}`}>
      {shown && showing === 'video' && <VideoWidget />}
      {shown && showing === 'spotify' && spotify && <SpotifyWidget spotify={spotify} />}
      {shown && showing === 'appleMusic' && appleMusic && <AppleMusicWidget appleMusic={appleMusic} />}
      {shown && showing === 'youtubeMusic' && youtubeMusic && <YouTubeMusicWidget youtubeMusic={youtubeMusic} />}
      {shown && showing === 'player' && player && <PlayerWidget player={player} />}
      {shown && showing === null && <MusicWidget source={null} artwork={null} onControl={() => {}} />}
    </div>
  )
}

/** Apple Music's music (the Music app's): what plays, its controls, opening Music on Now Playing. */
function AppleMusicWidget({ appleMusic }: { appleMusic: NonNullable<ReturnType<typeof useAppleMusicSource>> }) {
  return (
    <MusicWidget
      source={appleMusic.source}
      artwork={appleMusic.artwork}
      onOpen={() => {
        useAppleMusic.setState({ nowPlaying: true })
        go({ type: 'openApp', app: 'music' })
      }}
      onControl={(action) => {
        if (action === 'playPause') playOrPauseAppleMusic()
        else if (action === 'next') skipAppleMusic(1)
        else if (action === 'previous') skipAppleMusic(-1)
        else if (action === 'toggleShuffle') toggleShuffleAppleMusic()
        else if (action === 'cycleRepeat') cycleRepeatAppleMusic()
      }}
    />
  )
}

/** YouTube Music's music: what plays, its controls, opening YouTube Music on Now Playing. */
function YouTubeMusicWidget({ youtubeMusic }: { youtubeMusic: NonNullable<ReturnType<typeof useYouTubeMusicSource>> }) {
  return (
    <MusicWidget
      source={youtubeMusic.source}
      artwork={youtubeMusic.artwork}
      onOpen={() => {
        useYouTubeMusic.setState({ nowPlaying: true })
        go({ type: 'openApp', app: 'youtubeMusic' })
      }}
      onControl={(action) => {
        if (action === 'playPause') playOrPauseYouTubeMusic()
        else if (action === 'next') skipYouTubeMusic(1)
        else if (action === 'previous') skipYouTubeMusic(-1)
        else if (action === 'toggleShuffle') toggleShuffleYouTubeMusic()
        else if (action === 'cycleRepeat') cycleRepeatYouTubeMusic()
      }}
    />
  )
}

/** Player's music (the game's music folder): what plays, its controls, opening Player on Now Playing. */
function PlayerWidget({ player }: { player: NonNullable<ReturnType<typeof usePlayerSource>> }) {
  return (
    <MusicWidget
      source={player.source}
      artwork={player.artwork}
      onOpen={() => {
        usePlayer.setState({ nowPlaying: true })
        go({ type: 'openApp', app: 'player' })
      }}
      onControl={(action) => {
        if (action === 'playPause') playOrPausePlayer()
        else if (action === 'next') skipPlayer(1)
        else if (action === 'previous') skipPlayer(-1)
        else if (action === 'toggleShuffle') setShufflePlayer(player.source.shuffle !== true)
        else if (action === 'cycleRepeat') cycleRepeatPlayer()
      }}
    />
  )
}

/** The Spotify app's music: what Spotify plays, its controls, opening the Spotify app on Now Playing. */
function SpotifyWidget({ spotify }: { spotify: NonNullable<ReturnType<typeof useSpotifySource>> }) {
  return (
    <MusicWidget
      source={spotify.source}
      artwork={spotify.artwork}
      onOpen={() => {
        useSpotify.setState({ nowPlaying: true })
        go({ type: 'openApp', app: 'spotify' })
      }}
      onControl={(action) => {
        if (action === 'playPause') playOrPause()
        else if (action === 'next') skip(1)
        else if (action === 'previous') skip(-1)
        else if (action === 'toggleShuffle') toggleShuffleSpotify()
        else if (action === 'cycleRepeat') cycleRepeatSpotify()
      }}
    />
  )
}

/**
 * Now Playing's music, as CarPlay's: the song, who it's by and its album at the left, its controls, how far it is
 * and shuffle and repeat; its cover at the right. Light (WestPlay Lite): a flat card, no tint of blurred cover, no
 * sliding of text; the time moves once a second. The song opens its app (if WestPlay has one for it).
 */
function MusicWidget({
  source,
  artwork,
  onOpen,
  onControl,
}: {
  source: MediaSource | null
  artwork: string | null
  onOpen?(): void
  onControl(action: MediaAction): void
}) {
  const albumArt = useCabin((state) => state.albumArt)
  const cover = albumArt ? artwork : null
  const controls = source?.controls
  const playing = source?.status === 'playing'
  const text = useText()
  const repeating = source?.repeat !== null && source?.repeat !== 'off' && source !== null

  return (
    <article className="widget now-playing np-wide">
      {/* The cover's frost behind the card, so it reads over any wallpaper (a still, tiny picture: LiteBackdrop). */}
      <LiteBackdrop src={cover} />
      <div className="lite-backdrop-shade" />
      <div className="np-main">
        <button type="button" className="np-text" onClick={onOpen} disabled={!onOpen}>
          <span className="title">{source?.title ?? text.notPlaying}</span>
          {source && (
            <Marquee className="artist" watch={source.artist}>
              {source.artist}
            </Marquee>
          )}
          {source && source.album && (
            <Marquee className="album" watch={source.album}>
              {source.album}
            </Marquee>
          )}
        </button>
        <div className="np-controls">
          <button
            type="button"
            aria-label={text.previous}
            disabled={!controls?.previous}
            onClick={() => onControl('previous')}
          >
            <PreviousGlyph size={38} />
          </button>
          <button
            type="button"
            aria-label={playing ? text.pause : text.play}
            disabled={!controls?.playPause}
            onClick={() => onControl('playPause')}
          >
            {playing ? <PauseGlyph size={46} /> : <PlayGlyph size={46} />}
          </button>
          <button type="button" aria-label={text.next} disabled={!controls?.next} onClick={() => onControl('next')}>
            <NextGlyph size={38} />
          </button>
        </div>
        {source && <Progress source={source} />}
        <div className="np-extras">
          <button
            type="button"
            className={source?.shuffle ? 'on' : undefined}
            aria-label={text.shuffle}
            aria-pressed={source?.shuffle === true}
            disabled={!controls?.shuffle}
            onClick={() => onControl('toggleShuffle')}
          >
            <ShuffleGlyph size={22} />
          </button>
          <button
            type="button"
            className={repeating ? 'on' : undefined}
            aria-label={text.repeat}
            aria-pressed={repeating}
            disabled={!controls?.repeat}
            onClick={() => onControl('cycleRepeat')}
          >
            {source?.repeat === 'track' ? <RepeatOneGlyph size={22} /> : <RepeatGlyph size={22} />}
          </button>
        </div>
      </div>
      <div className="np-art">
        {cover ? (
          <img src={cover} alt="" decoding="async" />
        ) : (
          <span className="art-placeholder" aria-hidden>
            <NoteGlyph size={56} />
          </span>
        )}
      </div>
    </article>
  )
}

/** How far into the song it is, and how much is left (m:ss and -m:ss), with a bar: the clock ticks once a second
 * while it plays, and the bar moves by a transform alone. */
function Progress({ source }: { source: MediaSource }) {
  const playing = source.status === 'playing'
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [playing])
  const duration = Math.max(0, source.durationMs)
  // A clock that hasn't ticked since the song's time was set can be older than it: never before it.
  const elapsed = Math.min(duration, source.positionMs + (playing ? Math.max(0, now - source.positionAt) : 0))
  const fraction = duration > 0 ? elapsed / duration : 0
  return (
    <div className="np-progress">
      <span>{clock(elapsed / 1000)}</span>
      <span className="np-bar">
        <span className="np-fill" style={{ transform: `scaleX(${fraction})` }} />
      </span>
      <span>-{clock((duration - elapsed) / 1000)}</span>
    </div>
  )
}
