import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import Fastify from 'fastify'
import fs from 'fs'
import path from 'path'
import os from 'os'
import { audioRoutes } from '../routes/audio.js'

const FAKE_VIDEO_ID = 'test-range-video'
const FAKE_CACHE_PATH = path.join(os.homedir(), '.yt-translator', 'cache', `${FAKE_VIDEO_ID}.mp3`)
const FAKE_MP3 = Buffer.alloc(1024, 0xff) // 1 KB fake audio

vi.mock('../services/audioCache.js', () => ({
  isCached: vi.fn(),
  getCachePath: vi.fn(),
}))

describe('GET /audio/:videoId', () => {
  const app = Fastify()

  beforeAll(async () => {
    // Create real file for streaming tests
    fs.mkdirSync(path.dirname(FAKE_CACHE_PATH), { recursive: true })
    fs.writeFileSync(FAKE_CACHE_PATH, FAKE_MP3)

    const { isCached, getCachePath } = await import('../services/audioCache.js')
    vi.mocked(isCached).mockImplementation(async (id) => id === FAKE_VIDEO_ID)
    vi.mocked(getCachePath).mockImplementation((id) =>
      path.join(os.homedir(), '.yt-translator', 'cache', `${id}.mp3`)
    )

    await app.register(audioRoutes)
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
    try { fs.unlinkSync(FAKE_CACHE_PATH) } catch { /* ignore */ }
  })

  it('возвращает 404 если видео не закэшировано', async () => {
    const res = await app.inject({ method: 'GET', url: '/audio/unknown-video' })
    expect(res.statusCode).toBe(404)
  })

  it('возвращает 200 с полным файлом без Range заголовка', async () => {
    const res = await app.inject({ method: 'GET', url: `/audio/${FAKE_VIDEO_ID}` })
    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toContain('audio/mpeg')
    expect(res.headers['accept-ranges']).toBe('bytes')
    expect(res.rawPayload.length).toBe(FAKE_MP3.length)
  })

  it('возвращает 206 с частью файла при Range запросе', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/audio/${FAKE_VIDEO_ID}`,
      headers: { range: 'bytes=0-99' },
    })
    expect(res.statusCode).toBe(206)
    expect(res.headers['content-range']).toMatch(/^bytes 0-99\//)
    expect(res.rawPayload.length).toBe(100)
  })
})
