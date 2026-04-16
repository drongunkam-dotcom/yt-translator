import { describe, it, expect, vi, beforeEach } from 'vitest'

describe('api', () => {
  let mockGM: ReturnType<typeof vi.fn>
  let requestTranslation: any
  let getStatus: any
  let getAudioUrl: any

  beforeEach(async () => {
    // Reset modules to clear previous imports
    vi.resetModules()

    // Stub GM_xmlhttpRequest BEFORE importing the module
    mockGM = vi.fn()
    vi.stubGlobal('GM_xmlhttpRequest', mockGM)

    // Now dynamically import the module that uses GM_xmlhttpRequest
    const apiModule = await import('../api.js')
    requestTranslation = apiModule.requestTranslation
    getStatus = apiModule.getStatus
    getAudioUrl = apiModule.getAudioUrl

  })

  describe('requestTranslation', () => {
    it('отправляет POST /translate с url', async () => {
      mockGM.mockImplementation((details: any) => {
        details.onload({ status: 200, responseText: JSON.stringify({ jobId: 'j1', videoId: 'v1', status: 'pending' }) })
      })

      const result = await requestTranslation('https://youtube.com/watch?v=v1')
      expect(mockGM).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'POST', url: 'http://localhost:3000/translate' }),
      )
      expect(result).toEqual({ jobId: 'j1', videoId: 'v1', status: 'pending' })
    })

    it('бросает ошибку при не-ok ответе (onerror)', async () => {
      mockGM.mockImplementation((details: any) => {
        details.onerror({ status: 0, error: 'network error' })
      })
      await expect(requestTranslation('url')).rejects.toThrow('network error')
    })

    it('бросает ошибку при HTTP 4xx/5xx через onload', async () => {
      mockGM.mockImplementation((details: any) => {
        details.onload({ status: 404, responseText: '' })
      })
      await expect(requestTranslation('url')).rejects.toThrow('HTTP 404')
    })
  })

  describe('getStatus', () => {
    it('отправляет GET /status/:jobId', async () => {
      mockGM.mockImplementation((details: any) => {
        details.onload({ status: 200, responseText: JSON.stringify({ status: 'ready', videoId: 'v1' }) })
      })

      const result = await getStatus('job-123')
      expect(mockGM).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'GET', url: 'http://localhost:3000/status/job-123' }),
      )
      expect(result.status).toBe('ready')
    })
  })

  describe('getAudioUrl', () => {
    it('возвращает корректный URL', () => {
      expect(getAudioUrl('abc123')).toBe('http://localhost:3000/audio/abc123')
    })
  })
})
