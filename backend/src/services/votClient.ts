import VOTClient, { videoData as vdHelper } from '@vot.js/node'

const client = new VOTClient()

export function extractVideoId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtube.com') && u.pathname.startsWith('/watch')) {
      return u.searchParams.get('v')
    }
    if (u.hostname === 'youtu.be') {
      return u.pathname.slice(1) || null
    }
    return null
  } catch {
    return null
  }
}

const POLL_INTERVAL_MS = 5_000
const MAX_WAIT_MS = 5 * 60 * 1_000 // 5 минут

export async function pollTranslation(
  url: string,
  onProgress: (remainingTime: number) => void,
): Promise<string> {
  const videoData = await vdHelper.getVideoData(url)
  const deadline = Date.now() + MAX_WAIT_MS

  while (Date.now() < deadline) {
    const result = await client.translateVideo({
      videoData,
      requestLang: 'en',
      responseLang: 'ru',
    })

    if (result.translated && result.url) {
      return result.url
    }

    const remaining = result.remainingTime ?? 5
    onProgress(remaining)

    const waitMs = Math.min(remaining * 1_000, POLL_INTERVAL_MS)
    await sleep(waitMs > 0 ? waitMs : POLL_INTERVAL_MS)
  }

  throw new Error('Превышено время ожидания перевода (5 минут)')
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
