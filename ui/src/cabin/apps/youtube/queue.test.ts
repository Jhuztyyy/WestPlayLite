import { describe, expect, it, vi } from 'vitest'

const video = (id: string) => ({
  video: id,
  title: `Video ${id}`,
  channel: '',
  avatar: null,
  thumbnail: null,
  duration: '',
  views: '',
  age: '',
  live: false,
})

async function store() {
  vi.stubGlobal('window', {})
  vi.stubGlobal('location', { search: '' })
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  })
  return import('./youtube')
}

describe('the queue the player builds by hand', () => {
  it('plays a video added with nothing playing, then queues the next ones after it', async () => {
    const { addToQueue, useYouTube } = await store()
    addToQueue(video('AAAAAAAAAAA'), false)
    expect(useYouTube.getState().current?.video).toBe('AAAAAAAAAAA')

    addToQueue(video('BBBBBBBBBBB'), false)
    const ids = () => useYouTube.getState().queue?.videos.map((v) => v.video[0])
    expect(ids()).toEqual(['A', 'B'])
    addToQueue(video('CCCCCCCCCCC'), true)
    expect(ids()).toEqual(['A', 'C', 'B'])
    // A video already in it moves to where it's put; the one playing stays where it is.
    addToQueue(video('BBBBBBBBBBB'), true)
    expect(ids()).toEqual(['A', 'B', 'C'])
    addToQueue(video('AAAAAAAAAAA'), true)
    expect(ids()).toEqual(['A', 'B', 'C'])
  })
})

describe('Watch later', () => {
  it('keeps a video and lets it go', async () => {
    const { toggleWatchLater, useYouTube } = await store()
    toggleWatchLater(video('EEEEEEEEEEE'))
    toggleWatchLater(video('FFFFFFFFFFF'))
    expect(useYouTube.getState().watchLater.map((v) => v.video[0])).toEqual(['F', 'E'])
    toggleWatchLater(video('EEEEEEEEEEE'))
    expect(useYouTube.getState().watchLater.map((v) => v.video[0])).toEqual(['F'])
  })
})
