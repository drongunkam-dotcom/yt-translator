import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import Fastify from 'fastify'
import { translateRoutes } from '../routes/translate.js'

vi.mock('../services/votClient.js', () => ({
  extractVideoId: vi.fn((url: string) => {
    const m = url.match(/v=([^&]+)/)
    return m ? m[1] : null
  }),
  pollTranslation: vi.fn().mockResolvedValue('https://s3.yandex.net/audio.mp3'),
}))

vi.mock('../services/audioCache.js', () => ({
  isCached: vi.fn().mockResolvedValue(false),
  downloadToCache: vi.fn().mockResolvedValue('/cache/video.mp3'),
}))

vi.mock('../services/jobManager.js', () => ({
  createJob: vi.fn(),
  getJob: vi.fn(),
  updateJob: vi.fn(),
  clearJobs: vi.fn(),
}))

describe('POST /translate', () => {
  let app: ReturnType<typeof Fastify>

  beforeEach(async () => {
    vi.clearAllMocks()
    app = Fastify()
    await app.register(translateRoutes)
    await app.ready()
  })

  afterEach(() => app.close())

  it('возвращает 400 при отсутствии url', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/translate',
      payload: {},
    })
    expect(res.statusCode).toBe(400)
  })

  it('возвращает 400 при невалидном YouTube URL', async () => {
    const { extractVideoId } = await import('../services/votClient.js')
    vi.mocked(extractVideoId).mockReturnValueOnce(null)
    const res = await app.inject({
      method: 'POST',
      url: '/translate',
      payload: { url: 'https://vimeo.com/123' },
    })
    expect(res.statusCode).toBe(400)
    expect(JSON.parse(res.body)).toHaveProperty('error')
  })

  it('возвращает status:ready если видео уже закэшировано', async () => {
    const { isCached } = await import('../services/audioCache.js')
    vi.mocked(isCached).mockResolvedValueOnce(true)
    const res = await app.inject({
      method: 'POST',
      url: '/translate',
      payload: { url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' },
    })
    expect(res.statusCode).toBe(200)
    const body = JSON.parse(res.body)
    expect(body.status).toBe('ready')
    expect(body.videoId).toBe('jNQXAC9IVRw')
  })

  it('возвращает status:pending и jobId при новом видео', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/translate',
      payload: { url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' },
    })
    expect(res.statusCode).toBe(200)
    const body = JSON.parse(res.body)
    expect(body.status).toBe('pending')
    expect(body.jobId).toBeTruthy()
    expect(body.videoId).toBe('jNQXAC9IVRw')
  })
})

describe('GET /status/:jobId', () => {
  let app: ReturnType<typeof Fastify>

  beforeEach(async () => {
    vi.clearAllMocks()
    app = Fastify()
    await app.register(translateRoutes)
    await app.ready()
  })

  afterEach(() => app.close())

  it('возвращает 404 для несуществующей задачи', async () => {
    const { getJob } = await import('../services/jobManager.js')
    vi.mocked(getJob).mockReturnValueOnce(undefined)
    const res = await app.inject({ method: 'GET', url: '/status/nonexistent' })
    expect(res.statusCode).toBe(404)
  })

  it('возвращает статус задачи', async () => {
    const { getJob } = await import('../services/jobManager.js')
    vi.mocked(getJob).mockReturnValueOnce({
      status: 'pending',
      videoId: 'jNQXAC9IVRw',
      remainingTime: 30,
    })
    const res = await app.inject({ method: 'GET', url: '/status/job-123' })
    expect(res.statusCode).toBe(200)
    const body = JSON.parse(res.body)
    expect(body.status).toBe('pending')
    expect(body.videoId).toBe('jNQXAC9IVRw')
    expect(body.remainingTime).toBe(30)
  })
})
