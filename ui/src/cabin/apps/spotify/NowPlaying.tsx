import { type CSSProperties, type PointerEvent, useRef, useState } from 'react'
import { LiteBackdrop } from '../../shell/LiteBackdrop'
import { Marquee } from '../../shell/LiteMarquee'
import { useMenuTrigger } from '../../shell/liteMenu'
import { lite } from '../../state/liteWords'
import { useText } from '../../state/text'
import {
  AddGlyph,
  BackGlyph,
  CloseGlyph,
  ConnectGlyph,
  JamGlyph,
  LyricsGlyph,
  NextGlyph,
  PauseGlyph,
  PlayGlyph,
  PreviousGlyph,
  RepeatGlyph,
  VolumeGlyph,
  ShuffleGlyph,
} from './glyphs'
import { clock, trackCover } from './look'
import { Cover } from './parts'
import { trackMenuItems } from './liteTrackMenu'
import {
  currentTrack,
  cycleRepeat,
  jumpTo,
  openView,
  type Playback,
  playOrPause,
  positionOf,
  seek,
  setVolume,
  showSheet,
  skip,
  startJam,
  type SpotifyTrack,
  toggleSaved,
  toggleShuffle,
  transferTo,
  useAsked,
  useNow,
  useSaved,
  useSpotify,
} from './spotify'
import { LyricsLines } from '../Lyrics'

/** Adds the song to Liked Songs, or takes it out: the plus in a ring, or the green check. */
function LikeButton({ track, className }: { track: SpotifyTrack; className: string }) {
  const text = useText()
  const liked = useSaved(track.uri, track.saved)
  return (
    <button
      type="button"
      className={liked ? `${className} sp-add added` : `${className} sp-add`}
      aria-label={text.spotify.addToLiked}
      aria-pressed={liked}
      onClick={(event) => {
        event.stopPropagation()
        toggleSaved(track.uri, liked, { added: text.spotify.added, removed: text.spotify.removed })
      }}
    >
      <AddGlyph added={liked} />
    </button>
  )
}

/**
 * The mini player, at the foot of the app while Now Playing is closed: on the song's colour, its cover and
 * names, Liked, Play or Pause, and its time as a thin line along the bottom. Pressed, Now Playing opens.
 */
export function MiniPlayer({ aside }: { aside: boolean }) {
  const text = useText()
  const playback = useSpotify((state) => state.playback)
  const open = useSpotify((state) => state.nowPlaying)
  const now = useNow(playback?.playing ?? false)
  const track = currentTrack(playback)
  if (!playback || !track) return null
  const share = track.duration > 0 ? positionOf(playback, now) / track.duration : 0
  return (
    <div
      className={open || aside ? 'sp-mini away' : 'sp-mini'}
      style={{ '--song': track.color } as CSSProperties}
      role="button"
      tabIndex={0}
      aria-label={text.spotify.nowPlaying}
      onClick={() => useSpotify.setState({ nowPlaying: true })}
    >
      <Cover key={track.uri} item={trackCover(track)} className="sp-mini-cover" />
      <span className="sp-mini-text">
        <span className="sp-mini-name">{track.name}</span>
        <span className="sp-mini-artists">{track.artists.map((a) => a.name).join(', ')}</span>
      </span>
      <LikeButton track={track} className="sp-mini-button" />
      <button
        type="button"
        className="sp-mini-button sp-mini-play"
        aria-label={playback.playing ? text.pause : text.play}
        onClick={(event) => {
          event.stopPropagation()
          playOrPause()
        }}
      >
        {playback.playing ? <PauseGlyph /> : <PlayGlyph />}
      </button>
      <span className="sp-mini-time" style={{ '--share': share } as CSSProperties} />
    </div>
  )
}

/**
 * Now Playing, over the app (it rises from the mini player), as CarPlay's own (WestPlay Lite's): washed in the
 * song's colour, Back at the left and Queue & Jam at the right, the names (song, artist, album) with Previous, Play
 * and Next under them, the time with what is left of it, Add, Shuffle, Repeat and Spotify Connect at the foot, and
 * the cover at the right (the song's words in its place, when asked). The queue, Spotify Connect's devices and Jam
 * are in the Queue & Jam sheet. Lite: no blurs, no moving colours; the cover is one picture.
 */
export function NowPlaying() {
  const text = useText()
  const open = useSpotify((state) => state.nowPlaying)
  const showLyrics = useSpotify((state) => state.lyrics)
  const sheet = useSpotify((state) => state.sheet)
  const playback = useSpotify((state) => state.playback)
  const track = currentTrack(playback)
  // The song's menu (hooks: before the return below).
  const liked = useSaved(track?.uri ?? '', track?.saved)
  const trigger = useMenuTrigger(
    () => (track ? trackMenuItems(track, liked, { added: text.spotify.added, removed: text.spotify.removed }) : []),
    track?.name,
  )
  if (!playback || !track) return null
  const close = () => useSpotify.setState({ nowPlaying: false, sheet: false })
  const toArtist = (uri: string) => {
    close()
    openView({ kind: 'artist', uri })
  }
  const toAlbum = () => {
    close()
    openView({ kind: 'collection', uri: track.album.uri })
  }
  return (
    <div
      className={`sp-now spl${open ? ' open' : ''}${showLyrics ? ' lyrics' : ''}`}
      style={{ '--song': track.color } as CSSProperties}
      aria-hidden={!open}
    >
      <LiteBackdrop src={track.image} />
      <div className="lite-backdrop-shade" />
      <div className="spl-head">
        <button type="button" className="spl-round" aria-label={text.spotify.close} onClick={close}>
          <BackGlyph />
        </button>
        <div className="spl-head-end">
          <button
            type="button"
            className={showLyrics ? 'spl-round on' : 'spl-round'}
            aria-label={text.spotify.lyrics}
            aria-pressed={showLyrics}
            onClick={() => useSpotify.setState({ lyrics: !showLyrics })}
          >
            <LyricsGlyph />
          </button>
          <button type="button" className="spl-pill" onClick={() => showSheet(true)}>
            {lite.queueAndJam}
          </button>
        </div>
      </div>
      <div className="spl-body">
        <div className="spl-main">
          <div className="spl-names" {...trigger}>
            <Marquee className="spl-name" watch={`${track.uri}:${track.name}`}>
              {track.name}
            </Marquee>
            <Marquee className="spl-artists" watch={track.artists.map((artist) => artist.name).join(', ')}>
              {track.artists.map((artist, i) => (
                <span key={artist.uri}>
                  {i > 0 && ', '}
                  <button type="button" onClick={() => toArtist(artist.uri)}>
                    {artist.name}
                  </button>
                </span>
              ))}
            </Marquee>
            <button type="button" className="spl-album" onClick={toAlbum}>
              <Marquee watch={track.album.name}>{track.album.name}</Marquee>
            </button>
          </div>
          <div className="spl-transport">
            <button type="button" className="spl-skip" aria-label={text.spotify.previous} onClick={() => skip(-1)}>
              <PreviousGlyph />
            </button>
            <button
              type="button"
              className="spl-skip spl-play"
              aria-label={playback.playing ? text.pause : text.play}
              onClick={() => playOrPause()}
            >
              {playback.playing ? <PauseGlyph /> : <PlayGlyph />}
            </button>
            <button type="button" className="spl-skip" aria-label={text.spotify.next} onClick={() => skip(1)}>
              <NextGlyph />
            </button>
          </div>
          <Progress playback={playback} track={track} />
          <div className="spl-tools">
            <LikeButton track={track} className="spl-tool" />
            <button
              type="button"
              className={playback.shuffle ? 'spl-tool on' : 'spl-tool'}
              aria-label={text.spotify.shuffle}
              aria-pressed={playback.shuffle}
              onClick={toggleShuffle}
            >
              <ShuffleGlyph />
            </button>
            <button
              type="button"
              className={playback.repeat !== 'off' ? 'spl-tool on' : 'spl-tool'}
              aria-label={text.spotify.repeat}
              aria-pressed={playback.repeat !== 'off'}
              onClick={cycleRepeat}
            >
              <RepeatGlyph one={playback.repeat === 'one'} />
            </button>
            <button
              type="button"
              className={playback.here ? 'spl-tool' : 'spl-tool on'}
              aria-label={lite.connect}
              onClick={() => showSheet(true)}
            >
              <ConnectGlyph />
            </button>
          </div>
        </div>
        <div className="spl-art">
          {showLyrics ? (
            <Words key={track.uri} playback={playback} track={track} />
          ) : (
            <Cover
              key={track.uri}
              item={trackCover(track)}
              className={playback.direction === 1 ? 'sp-now-cover from-right' : 'sp-now-cover from-left'}
            />
          )}
        </div>
      </div>
      {sheet && open && <QueueJamSheet playback={playback} />}
    </div>
  )
}

/**
 * WestPlay Lite's Queue & Jam sheet, over Now Playing: the queue (the song now, those to come: pressed, one plays),
 * Spotify Connect's devices (pressed, what plays moves there), the Jam, and the playing device's volume.
 */
function QueueJamSheet({ playback }: { playback: Playback }) {
  const text = useText()
  const jam = playback.jam
  const others = playback.devices.filter((device) => device.name)
  return (
    <div className="spl-sheet" role="dialog" aria-label={lite.queueAndJam}>
      <div className="spl-sheet-head">
        <h2>{lite.queueAndJam}</h2>
        <button type="button" className="spl-round" aria-label={lite.close} onClick={() => showSheet(false)}>
          <CloseGlyph />
        </button>
      </div>
      <div className="spl-sheet-body">
        <section className="spl-sheet-queue">
          <Queue playback={playback} />
        </section>
        <section className="spl-sheet-side">
          <h3>{lite.connect}</h3>
          {others.length === 0 ? (
            <p className="spl-note">{lite.noDevices}</p>
          ) : (
            <div className="spl-devices">
              {others.map((device) => (
                <button
                  key={device.id}
                  type="button"
                  className={device.active ? 'spl-device on' : 'spl-device'}
                  onClick={() => transferTo(device)}
                >
                  <ConnectGlyph />
                  <span className="spl-device-name">{device.here ? lite.thisCab : device.name}</span>
                  <span className="spl-device-kind">{device.active ? text.spotify.nowPlaying : device.type}</span>
                </button>
              ))}
            </div>
          )}
          <h3>{lite.jam}</h3>
          {jam?.link ? (
            <div className="spl-jam">
              <small>{lite.jamLink}</small>
              <b className="spl-link">{jam.link}</b>
              <button
                type="button"
                className="spl-pill"
                onClick={() => void navigator.clipboard?.writeText(jam.link ?? '').catch(() => {})}
              >
                {lite.copyLink}
              </button>
            </div>
          ) : (
            <div className="spl-jam">
              <p className="spl-note">
                {jam?.starting ? lite.jamStarting : jam?.failed ? lite.jamFailed : lite.jamHint}
              </p>
              <button type="button" className="spl-pill" disabled={jam?.starting} onClick={startJam}>
                <JamGlyph /> {lite.startJam}
              </button>
            </div>
          )}
          {playback.volume !== null && <Volume volume={playback.volume} />}
        </section>
      </div>
    </div>
  )
}

/** The playing device's volume: Spotify's speaker (pressed, it mutes, or plays again as loud as it was), and
 * its bar (dragged, the volume follows). */
function Volume({ volume }: { volume: number }) {
  const text = useText()
  const bar = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const before = useRef(volume || 0.5)
  const at = (event: PointerEvent) => {
    const box = bar.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  }
  return (
    <div className="sp-volume">
      <button
        type="button"
        className="sp-icon-button"
        aria-label={volume === 0 ? text.spotify.unmute : text.spotify.mute}
        onClick={() => {
          if (volume > 0) before.current = volume
          setVolume(volume > 0 ? 0 : before.current, true)
        }}
      >
        <VolumeGlyph volume={volume} />
      </button>
      <div
        ref={bar}
        className={dragging ? 'sp-bar dragging' : 'sp-bar'}
        role="slider"
        aria-label={text.spotify.volume}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(volume * 100)}
        style={{ '--share': volume } as CSSProperties}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
          setVolume(at(event))
        }}
        onPointerMove={(event) => {
          if (dragging) setVolume(at(event))
        }}
        onPointerUp={(event) => {
          if (!dragging) return
          setVolume(at(event), true)
          setDragging(false)
        }}
        onPointerCancel={() => setDragging(false)}
      >
        <span className="sp-bar-fill" />
        <span className="sp-bar-knob" />
      </div>
    </div>
  )
}

/** The song's time: the bar (dragged, it seeks; let go, it plays from there) and the times under it. */
function Progress({ playback, track }: { playback: Playback; track: SpotifyTrack }) {
  const now = useNow(playback.playing)
  const bar = useRef<HTMLDivElement>(null)
  const [dragged, setDragged] = useState<number | null>(null)
  const position = dragged ?? positionOf(playback, now)
  const share = track.duration > 0 ? position / track.duration : 0
  const at = (event: PointerEvent) => {
    const box = bar.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * track.duration
  }
  return (
    <div className="sp-progress">
      <div
        ref={bar}
        className={dragged === null ? 'sp-bar' : 'sp-bar dragging'}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={track.duration}
        aria-valuenow={Math.round(position)}
        style={{ '--share': share } as CSSProperties}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragged(at(event))
        }}
        onPointerMove={(event) => {
          if (dragged !== null) setDragged(at(event))
        }}
        onPointerUp={(event) => {
          if (dragged === null) return
          seek(at(event))
          setDragged(null)
        }}
        onPointerCancel={() => setDragged(null)}
      >
        <span className="sp-bar-fill" />
        <span className="sp-bar-knob" />
      </div>
      <div className="sp-times">
        <span>{clock(position)}</span>
        <span>−{clock(Math.max(0, track.duration - position))}</span>
      </div>
    </div>
  )
}

/** The song's words, in the cover's place (Spotify's Lyrics card): in Spotify's colours for the song, the words
 * to come in one and those sung in the other, a line pressed played from; where they're from under. */
function Words({ playback, track }: { playback: Playback; track: SpotifyTrack }) {
  const text = useText()
  const asked = useAsked({ ask: 'lyrics', uri: track.uri })
  const now = useNow(playback.playing, true)
  const lyrics = asked.answer
  const colors = lyrics?.colors
  const style = colors
    ? ({
        '--lyrics-back': colors.background,
        '--lyrics-text': colors.text,
        '--lyrics-lit': colors.highlight,
      } as CSSProperties)
    : undefined
  return (
    <div className="sp-lyrics-card" style={style}>
      {asked.failed ? (
        <div className="sp-lyrics-note">
          <p>{text.spotify.failed}</p>
          <button type="button" className="sp-pill white small" onClick={asked.retry}>
            {text.spotify.tryAgain}
          </button>
        </div>
      ) : !lyrics ? (
        <div className="sp-lyrics-wait" role="progressbar" />
      ) : lyrics.lines.length === 0 ? (
        <div className="sp-lyrics-note">
          <p>{text.spotify.noLyrics}</p>
        </div>
      ) : (
        <LyricsLines
          className="sp-lyrics"
          lyrics={lyrics}
          position={positionOf(playback, now)}
          onSeek={seek}
          before={!lyrics.synced && <p className="sp-lyrics-unsynced">{text.spotify.notSynced}</p>}
          after={lyrics.provider ? <small>{text.spotify.lyricsFrom(lyrics.provider)}</small> : null}
        />
      )}
    </div>
  )
}

/** The queue: the song now, then the songs to come from where it plays. Pressed, one plays. */
function Queue({ playback }: { playback: Playback }) {
  const text = useText()
  const track = currentTrack(playback)!
  const next = playback.tracks.slice(playback.index + 1, playback.index + 12)
  const jump = (offset: number) => jumpTo(offset)
  return (
    <div className="sp-queue">
      <h3>{text.spotify.nowPlaying}</h3>
      <QueueRow track={track} current />
      {next.length > 0 && (
        <h3>{playback.context?.name ? text.spotify.nextFrom(playback.context.name) : text.spotify.nextUp}</h3>
      )}
      {next.map((song, i) => (
        <QueueRow key={`${song.uri}:${i}`} track={song} onPlay={() => jump(i + 1)} />
      ))}
    </div>
  )
}

function QueueRow({ track, current = false, onPlay }: { track: SpotifyTrack; current?: boolean; onPlay?(): void }) {
  return (
    <button
      type="button"
      className={current ? 'sp-queue-row sp-current' : 'sp-queue-row'}
      onClick={onPlay}
      disabled={current}
    >
      <Cover item={trackCover(track)} />
      <span className="sp-track-text">
        <span className="sp-track-name">{track.name}</span>
        <span className="sp-track-artists">{track.artists.map((a) => a.name).join(', ')}</span>
      </span>
    </button>
  )
}
