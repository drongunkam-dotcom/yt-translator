export type JobStatus = 'pending' | 'ready' | 'error'

export interface Job {
  status: JobStatus
  videoId: string
  remainingTime?: number
  error?: string
}

const jobs = new Map<string, Job>()

export function createJob(jobId: string, videoId: string): void {
  jobs.set(jobId, { status: 'pending', videoId })
}

export function getJob(jobId: string): Job | undefined {
  return jobs.get(jobId)
}

export function updateJob(jobId: string, update: Partial<Job>): void {
  const existing = jobs.get(jobId)
  if (existing) {
    jobs.set(jobId, { ...existing, ...update })
  }
}

export function clearJobs(): void {
  jobs.clear()
}
