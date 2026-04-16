const DRIFT_THRESHOLD = 0.3 // секунды
const DRIFT_CHECK_INTERVAL = 2000 // мс

let audio: HTMLAudioElement | null = null
let driftTimer: ReturnType<typeof setInterval> | null = null

export function createAudioPlayer(audioUrl: string): void {
  if (audio) destroyAudioPlayer()

  audio = new Audio(audioUrl)
  audio.volume = 1.0

  const video = getVideo()
  video.addEventListener('play', onPlay)
  video.addEventListener('pause', onPause)
  video.addEventListener('seeked', onSeeked)
  video.addEventListener('ratechange', onRateChange)

  video.volume = 0.2

  driftTimer = setInterval(correctDrift, DRIFT_CHECK_INTERVAL)
}

export function destroyAudioPlayer(): void {
  const video = findVideo()
  if (video) {
    video.removeEventListener('play', onPlay)
    video.removeEventListener('pause', onPause)
    video.removeEventListener('seeked', onSeeked)
    video.removeEventListener('ratechange', onRateChange)
    video.volume = 1.0
  }

  if (driftTimer !== null) {
    clearInterval(driftTimer)
    driftTimer = null
  }

  if (audio) {
    audio.pause()
    audio = null
  }
}

function onPlay(): void {
  if (!audio) return
  const video = getVideo()
  audio.currentTime = video.currentTime
  audio.play().catch(() => {})
}

function onPause(): void {
  audio?.pause()
}

function onSeeked(): void {
  if (!audio) return
  audio.currentTime = getVideo().currentTime
}

function onRateChange(): void {
  if (!audio) return
  audio.playbackRate = getVideo().playbackRate
}

function correctDrift(): void {
  if (!audio) return
  const video = getVideo()
  if (video.paused) return
  const drift = Math.abs(audio.currentTime - video.currentTime)
  if (drift > DRIFT_THRESHOLD) {
    audio.currentTime = video.currentTime
  }
}

function findVideo(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>('video')
}

function getVideo(): HTMLVideoElement {
  const v = findVideo()
  if (!v) throw new Error('YouTube video element not found')
  return v
}
