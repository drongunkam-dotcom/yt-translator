import { describe, it, expect, afterEach } from 'vitest'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import { isCached, getCachePath, downloadToCache, ensureCacheDir } from '../services/audioCache.js'

const TEST_ID = `test-${Date.now()}`

describe('audioCache', () => {
  afterEach(async () => {
    try { await fs.unlink(getCachePath(TEST_ID)) } catch { /* файл мог не создаться */ }
  })

  it('getCachePath возвращает путь внутри ~/.yt-translator/cache/', () => {
    const p = getCachePath('abc123')
    expect(p).toContain(path.join('.yt-translator', 'cache', 'abc123.mp3'))
  })

  it('isCached возвращает false если файл не существует', async () => {
    expect(await isCached(TEST_ID)).toBe(false)
  })

  it('isCached возвращает true после создания файла', async () => {
    await ensureCacheDir()
    await fs.writeFile(getCachePath(TEST_ID), Buffer.from('fake mp3'))
    expect(await isCached(TEST_ID)).toBe(true)
  })
})
