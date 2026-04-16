import path from 'path'
import os from 'os'
import fs from 'fs/promises'
import { createWriteStream } from 'fs'
import { pipeline } from 'stream/promises'
import { Readable } from 'stream'

const CACHE_DIR = path.join(os.homedir(), '.yt-translator', 'cache')

export function getCachePath(videoId: string): string {
  return path.join(CACHE_DIR, `${videoId}.mp3`)
}

export async function ensureCacheDir(): Promise<void> {
  await fs.mkdir(CACHE_DIR, { recursive: true })
}

export async function isCached(videoId: string): Promise<boolean> {
  try {
    await fs.access(getCachePath(videoId))
    return true
  } catch {
    return false
  }
}

export async function downloadToCache(videoId: string, s3Url: string): Promise<string> {
  await ensureCacheDir()
  const dest = getCachePath(videoId)
  const response = await fetch(s3Url)
  if (!response.ok) {
    throw new Error(`Не удалось скачать MP3: HTTP ${response.status}`)
  }
  if (!response.body) {
    throw new Error('Пустой ответ от S3')
  }
  const writer = createWriteStream(dest)
  try {
    await pipeline(Readable.fromWeb(response.body as ReadableStream<Uint8Array>), writer)
  } catch (err) {
    await fs.unlink(dest).catch(() => {})
    throw err
  }
  return dest
}
