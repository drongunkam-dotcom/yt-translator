const BASE_URL = 'http://localhost:3000'

export interface TranslateResponse {
  jobId: string
  videoId: string
  status: 'ready' | 'pending'
}

export interface StatusResponse {
  status: 'pending' | 'ready' | 'error'
  videoId: string
  remainingTime?: number
}

interface GMXHRDetails {
  method: 'GET' | 'POST'
  url: string
  headers?: Record<string, string>
  data?: string
  onload?: (res: { status: number; responseText: string }) => void
  onerror?: (res: { status: number; error?: string }) => void
}

function gmFetch<T>(method: 'GET' | 'POST', url: string, body?: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const _gm = (globalThis as Record<string, unknown>).GM_xmlhttpRequest as
      | ((d: GMXHRDetails) => void)
      | undefined
    if (!_gm) {
      reject(new Error('GM_xmlhttpRequest is not available'))
      return
    }
    _gm({
      method,
      url,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      data: body ? JSON.stringify(body) : undefined,
      onload(res) {
        if (res.status >= 200 && res.status < 300) {
          resolve(JSON.parse(res.responseText) as T)
        } else {
          reject(new Error(`HTTP ${res.status}`))
        }
      },
      onerror(res) {
        reject(new Error(res.error ?? `Ошибка запроса: ${res.status}`))
      },
    })
  })
}

export function requestTranslation(url: string): Promise<TranslateResponse> {
  return gmFetch<TranslateResponse>('POST', `${BASE_URL}/translate`, { url })
}

export function getStatus(jobId: string): Promise<StatusResponse> {
  return gmFetch<StatusResponse>('GET', `${BASE_URL}/status/${jobId}`)
}

export function getAudioUrl(videoId: string): string {
  return `${BASE_URL}/audio/${videoId}`
}
