import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import Fastify from 'fastify'
import { healthRoutes } from '../routes/health.js'

describe('GET /health', () => {
  const app = Fastify()

  beforeAll(async () => {
    await app.register(healthRoutes)
    await app.ready()
  })

  afterAll(() => app.close())

  it('возвращает {ok: true} со статусом 200', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body)).toEqual({ ok: true })
  })
})
