import { describe, it, expect, vi, beforeEach } from 'vitest'
import { extractVideoId } from '../services/votClient.js'

// Тесты для чистой функции extractVideoId — не требуют моков
describe('extractVideoId', () => {
  it('извлекает id из полного URL youtube.com/watch', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=jNQXAC9IVRw')).toBe('jNQXAC9IVRw')
  })

  it('извлекает id из URL с дополнительными параметрами', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=jNQXAC9IVRw&t=42')).toBe('jNQXAC9IVRw')
  })

  it('извлекает id из youtu.be короткой ссылки', () => {
    expect(extractVideoId('https://youtu.be/jNQXAC9IVRw')).toBe('jNQXAC9IVRw')
  })

  it('возвращает null для не-YouTube URL', () => {
    expect(extractVideoId('https://vimeo.com/123456')).toBeNull()
  })

  it('возвращает null для некорректного URL', () => {
    expect(extractVideoId('это не урл')).toBeNull()
  })
})

// Тест polling-цикла с мокнутым vot.js
describe('pollTranslation', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.unmock('@vot.js/node')
  })

  it('возвращает S3 URL когда перевод сразу готов', async () => {
    vi.doMock('@vot.js/node', () => ({
      default: vi.fn().mockReturnValue({
        translateVideo: vi.fn().mockResolvedValue({
          translated: true,
          url: 'https://s3.yandex.net/audio.mp3',
          status: 1,
        }),
      }),
      videoData: {
        getVideoData: vi.fn().mockResolvedValue({
          url: 'https://youtu.be/jNQXAC9IVRw',
          videoId: 'jNQXAC9IVRw',
          host: 'youtube',
        }),
      },
    }))

    const { pollTranslation } = await import('../services/votClient.js')
    const url = await pollTranslation('https://www.youtube.com/watch?v=jNQXAC9IVRw', vi.fn())
    expect(url).toBe('https://s3.yandex.net/audio.mp3')
  })

  it('делает повторные попытки при статусе WAITING и в итоге возвращает URL', async () => {
    vi.useFakeTimers()
    let attempt = 0

    vi.doMock('@vot.js/node', () => ({
      default: vi.fn().mockReturnValue({
        translateVideo: vi.fn().mockImplementation(async () => {
          attempt++
          if (attempt < 3) {
            return { translated: false, status: 2, remainingTime: 0 }
          }
          return { translated: true, url: 'https://s3.yandex.net/audio.mp3', status: 1 }
        }),
      }),
      videoData: {
        getVideoData: vi.fn().mockResolvedValue({
          url: 'https://youtu.be/jNQXAC9IVRw',
          videoId: 'jNQXAC9IVRw',
          host: 'youtube',
        }),
      },
    }))

    const { pollTranslation } = await import('../services/votClient.js')
    const onProgress = vi.fn()

    const promise = pollTranslation('https://www.youtube.com/watch?v=jNQXAC9IVRw', onProgress)
    await vi.runAllTimersAsync()
    const url = await promise

    vi.useRealTimers()
    expect(url).toBe('https://s3.yandex.net/audio.mp3')
    expect(attempt).toBe(3)
    expect(onProgress).toHaveBeenCalledTimes(2) // вызывается при каждом WAITING
  })
})
