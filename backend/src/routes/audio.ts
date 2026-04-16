import type { FastifyPluginAsync } from 'fastify'
import fs from 'fs'
import { isCached, getCachePath } from '../services/audioCache.js'

export const audioRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Params: { videoId: string } }>('/audio/:videoId', async (req, reply) => {
    const { videoId } = req.params

    if (!(await isCached(videoId))) {
      return reply.status(404).send({ error: 'Аудио не найдено в кэше' })
    }

    const filePath = getCachePath(videoId)
    const stat = fs.statSync(filePath)
    const fileSize = stat.size
    const rangeHeader = req.headers.range

    reply
      .header('Accept-Ranges', 'bytes')
      .header('Content-Type', 'audio/mpeg')

    if (rangeHeader) {
      const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-')
      const start = parseInt(startStr, 10)
      const end = endStr ? parseInt(endStr, 10) : fileSize - 1
      const chunkSize = end - start + 1

      reply
        .status(206)
        .header('Content-Range', `bytes ${start}-${end}/${fileSize}`)
        .header('Content-Length', chunkSize)

      return reply.send(fs.createReadStream(filePath, { start, end }))
    }

    reply.header('Content-Length', fileSize)
    return reply.send(fs.createReadStream(filePath))
  })
}
