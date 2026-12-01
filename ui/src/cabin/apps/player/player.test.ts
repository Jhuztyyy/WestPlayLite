import { describe, expect, it } from 'vitest'
import { coverOf, currentSong, fileNameOf, nameOf, playlistsOf, positionOf } from './player'

describe('Player', () => {
  it('names a song by its title, else by its file without its extension', () => {
    expect(nameOf({ file: 'a.mp3', title: 'Night Drive', seconds: 1 })).toBe('Night Drive')
    expect(nameOf({ file: 'weigh station (live).mp3', seconds: 1 })).toBe('weigh station (live)')
    expect(nameOf({ file: 'no extension', seconds: 1 })).toBe('no extension')
  })

  it('names a song in a playlist by its file alone, not its folders', () => {
    expect(fileNameOf({ file: 'Roadtrip/Day 1/Mile 100.mp3', playlist: 'Roadtrip', seconds: 1 })).toBe('Mile 100.mp3')
    expect(fileNameOf({ file: 'a.mp3', seconds: 1 })).toBe('a.mp3')
    expect(nameOf({ file: 'Roadtrip/Mile 100.mp3', playlist: 'Roadtrip', seconds: 1 })).toBe('Mile 100')
  })

  it('makes the folders of the music folder its playlists, in the order the folder lists them', () => {
    const songs = [
      { file: 'loose.mp3', seconds: 1 },
      { file: 'Roadtrip/a.mp3', playlist: 'Roadtrip', seconds: 1 },
      { file: 'Night Shift/b.mp3', playlist: 'Night Shift', seconds: 1 },
      { file: 'Roadtrip/Day 2/c.mp3', playlist: 'Roadtrip', seconds: 1 },
    ]
    expect(playlistsOf(songs).map((list) => [list.name, list.songs.map((song) => song.file)])).toEqual([
      ['Roadtrip', ['Roadtrip/a.mp3', 'Roadtrip/Day 2/c.mp3']],
      ['Night Shift', ['Night Shift/b.mp3']],
    ])
    expect(playlistsOf([{ file: 'loose.mp3', seconds: 1 }])).toEqual([])
    expect(playlistsOf(null)).toEqual([])
  })

  it('shows a cover only when the song has one', () => {
    expect(coverOf({ file: 'a.mp3', seconds: 1, cover: '0011.jpg' })).toBe('https://westplay.music-covers/0011.jpg')
    expect(coverOf({ file: 'a.mp3', seconds: 1 })).toBeNull()
    expect(coverOf(null)).toBeNull()
  })

  it('finds the song playing in the folder, or the file alone when the folder no longer lists it', () => {
    const songs = [{ file: 'a.mp3', title: 'A', seconds: 10 }]
    const playing = (file: string) => ({ file, at: 0 }) as Parameters<typeof positionOf>[0]
    expect(currentSong({ songs, playback: playing('a.mp3') })).toBe(songs[0])
    expect(currentSong({ songs, playback: playing('gone.mp3') })).toEqual({ file: 'gone.mp3', seconds: 0 })
    expect(currentSong({ songs, playback: null })).toBeNull()
  })

  it('runs the time on while it plays, never past the song’s end, and holds it paused or loading', () => {
    const base = {
      file: 'a.mp3',
      position: 10,
      duration: 12,
      shuffle: false,
      repeat: 'off' as const,
      volume: 1,
      index: 0,
      count: 1,
      at: 1000,
    }
    expect(positionOf({ ...base, playing: true, loading: false }, 2500)).toBe(11.5)
    expect(positionOf({ ...base, playing: true, loading: false }, 9000)).toBe(12)
    expect(positionOf({ ...base, playing: false, loading: false }, 9000)).toBe(10)
    expect(positionOf({ ...base, playing: true, loading: true }, 9000)).toBe(10)
    expect(positionOf(null, 9000)).toBe(0)
  })
})
