import Fastify from 'fastify'
import cors from '@fastify/cors'
import { healthRoutes } from './routes/health.js'
import { translateRoutes } from './routes/translate.js'
import { audioRoutes } from './routes/audio.js'

const app = Fastify({ logger: true })

await app.register(cors, {
  origin: [
    /^https?:\/\/localhost(:\d+)?$/,
    /^https?:\/\/.*\.youtube\.com$/,
    'https://www.youtube.com',
  ],
})

await app.register(healthRoutes)
await app.register(translateRoutes)
await app.register(audioRoutes)

await app.listen({ port: 3000, host: '127.0.0.1' })
console.log('Backend запущен на http://localhost:3000')
