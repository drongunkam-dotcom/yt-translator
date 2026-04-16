import { describe, it, expect, beforeEach } from 'vitest'
import { createJob, getJob, updateJob, clearJobs } from '../services/jobManager.js'

describe('jobManager', () => {
  beforeEach(() => clearJobs())

  it('createJob создаёт задачу со статусом pending', () => {
    createJob('job-1', 'video-abc')
    const job = getJob('job-1')
    expect(job).toEqual({ status: 'pending', videoId: 'video-abc' })
  })

  it('getJob возвращает undefined для несуществующей задачи', () => {
    expect(getJob('nonexistent')).toBeUndefined()
  })

  it('updateJob обновляет поля задачи', () => {
    createJob('job-2', 'video-xyz')
    updateJob('job-2', { status: 'ready', remainingTime: 0 })
    const job = getJob('job-2')
    expect(job?.status).toBe('ready')
    expect(job?.remainingTime).toBe(0)
  })

  it('updateJob сохраняет неизменённые поля', () => {
    createJob('job-3', 'video-qqq')
    updateJob('job-3', { remainingTime: 30 })
    const job = getJob('job-3')
    expect(job?.status).toBe('pending')
    expect(job?.videoId).toBe('video-qqq')
    expect(job?.remainingTime).toBe(30)
  })
})
