import { injectStrip, renderState, removeStrip } from './ui.js'
import { createAudioPlayer, destroyAudioPlayer } from './player.js'
import { requestTranslation, getStatus, getAudioUrl } from './api.js'
import { startObserver } from './observer.js'

let currentVideoId: string | null = null
let pollingTimer: ReturnType<typeof setTimeout> | null = null

function getVideoId(): string | null {
  return new URLSearchParams(location.search).get('v')
}

function stopPolling(): void {
  if (pollingTimer !== null) {
    clearTimeout(pollingTimer)
    pollingTimer = null
  }
}

async function startTranslation(): Promise<void> {
  renderState('loading')

  try {
    const { jobId, videoId, status } = await requestTranslation(location.href)

    if (status === 'ready') {
      onTranslationReady(videoId)
      return
    }

    pollStatus(jobId, videoId)
  } catch {
    renderState('error', { onRetry: startTranslation })
  }
}

const MAX_POLL_ATTEMPTS = 40

function pollStatus(jobId: string, videoId: string, attempt = 0): void {
  if (attempt >= MAX_POLL_ATTEMPTS) {
    renderState('error', { onRetry: startTranslation })
    return
  }

  pollingTimer = setTimeout(async () => {
    try {
      const res = await getStatus(jobId)

      if (res.status === 'ready') {
        onTranslationReady(videoId)
        return
      }

      if (res.status === 'error') {
        renderState('error', { onRetry: startTranslation })
        return
      }

      renderState('loading', { remainingTime: res.remainingTime })
      pollStatus(jobId, videoId, attempt + 1)
    } catch {
      renderState('error', { onRetry: startTranslation })
    }
  }, 3000)
}

function onTranslationReady(videoId: string): void {
  createAudioPlayer(getAudioUrl(videoId))
  renderState('ready', { onDisable: reset })
}

function reset(): void {
  stopPolling()
  destroyAudioPlayer()
  removeStrip()
  init()
}

function init(): void {
  const videoId = getVideoId()
  if (!videoId) return

  currentVideoId = videoId

  try {
    injectStrip(startTranslation)
  } catch {
    setTimeout(init, 500)
  }
}

function onNavigate(_newUrl: string): void {
  stopPolling()
  destroyAudioPlayer()
  removeStrip()

  const videoId = getVideoId()
  if (!videoId) {
    currentVideoId = null
    return
  }
  if (videoId !== currentVideoId) {
    setTimeout(init, 500)
  }
}

startObserver(onNavigate)
init()
