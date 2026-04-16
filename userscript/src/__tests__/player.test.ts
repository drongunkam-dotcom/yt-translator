import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createAudioPlayer, destroyAudioPlayer } from '../player.js'

describe('player', () => {
  let video: HTMLVideoElement
  let audioEl: {
    play: ReturnType<typeof vi.fn>
    pause: ReturnType<typeof vi.fn>
    currentTime: number
    playbackRate: number
    volume: number
    src: string
  }

  beforeEach(() => {
    vi.useFakeTimers()

    video = document.createElement('video')
    document.body.appendChild(video)

    audioEl = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      currentTime: 0,
      playbackRate: 1,
      volume: 1,
      src: '',
    }
    vi.spyOn(globalThis, 'Audio').mockImplementation((url?: string) => {
      if (url) {
        audioEl.src = url
      }
      return audioEl as unknown as HTMLAudioElement
    })
  })

  afterEach(() => {
    destroyAudioPlayer()
    video.remove()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('создаёт Audio элемент с переданным URL', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')
    expect(audioEl.src).toBe('http://localhost:3000/audio/abc')
  })

  it('ставит аудио на паузу при событии pause видео', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')
    video.dispatchEvent(new Event('pause'))
    expect(audioEl.pause).toHaveBeenCalledOnce()
  })

  it('синхронизирует currentTime при событии seeked', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')
    Object.defineProperty(video, 'currentTime', { value: 42, configurable: true })
    video.dispatchEvent(new Event('seeked'))
    expect(audioEl.currentTime).toBe(42)
  })

  it('синхронизирует playbackRate при событии ratechange', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')
    Object.defineProperty(video, 'playbackRate', { value: 1.5, configurable: true })
    video.dispatchEvent(new Event('ratechange'))
    expect(audioEl.playbackRate).toBe(1.5)
  })

  it('корректирует дрейф > 300мс каждые 2 секунды', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')

    Object.defineProperty(video, 'paused', { value: false, configurable: true })
    Object.defineProperty(video, 'currentTime', { value: 10, configurable: true })
    audioEl.currentTime = 10.5 // дрейф 500мс — выше порога

    vi.advanceTimersByTime(2000)
    expect(audioEl.currentTime).toBe(10)
  })

  it('не корректирует дрейф < 300мс', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')

    Object.defineProperty(video, 'paused', { value: false, configurable: true })
    Object.defineProperty(video, 'currentTime', { value: 10, configurable: true })
    audioEl.currentTime = 10.2 // дрейф 200мс — ниже порога

    vi.advanceTimersByTime(2000)
    expect(audioEl.currentTime).toBe(10.2) // не тронули
  })

  it('destroyAudioPlayer останавливает аудио и чистит слушатели', () => {
    createAudioPlayer('http://localhost:3000/audio/abc')
    destroyAudioPlayer()
    video.dispatchEvent(new Event('pause'))
    // pause вызывается 1 раз в destroy, не дополнительный раз от события
    expect(audioEl.pause).toHaveBeenCalledOnce()
  })
})
