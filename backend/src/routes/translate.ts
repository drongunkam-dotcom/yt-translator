import type { FastifyPluginAsync } from 'fastify'
import { randomUUID } from 'crypto'
import { extractVideoId, pollTranslation } from '../services/votClient.js'
import { isCached, downloadToCache } from '../services/audioCache.js'
import { createJob, getJob, updateJob } from '../services/jobManager.js'

interface TranslateBody {
  url?: string
}

export const translateRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: TranslateBody }>('/translate', async (req, reply) => {
    const { url } = req.body ?? {}

    if (!url || typeof url !== 'string') {
      return reply.status(400).send({ error: 'Поле url обязательно' })
    }

    const videoId = extractVideoId(url)
    if (!videoId) {
      return reply.status(400).send({ error: 'Некорректный YouTube URL' })
    }

    if (await isCached(videoId)) {
      return { jobId: videoId, videoId, status: 'ready' }
    }

    const jobId = randomUUID()
    createJob(jobId, videoId)

    runTranslationJob(jobId, videoId, url).catch((err: Error) => {
      updateJob(jobId, { status: 'error', error: err.message })
    })

    return { jobId, videoId, status: 'pending' }
  })

  app.get<{ Params: { jobId: string } }>('/status/:jobId', async (req, reply) => {
    const job = getJob(req.params.jobId)
    if (!job) {
      return reply.status(404).send({ error: 'Задача не найдена' })
    }
    return {
      status: job.status,
      videoId: job.videoId,
      remainingTime: job.remainingTime,
    }
  })
}

async function runTranslationJob(jobId: string, videoId: string, url: string): Promise<void> {
  const s3Url = await pollTranslation(url, (remainingTime) => {
    updateJob(jobId, { remainingTime })
  })

  await downloadToCache(videoId, s3Url)
  updateJob(jobId, { status: 'ready', remainingTime: 0 })
}
