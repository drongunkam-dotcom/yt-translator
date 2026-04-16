import { describe, it, expect, beforeEach } from 'vitest'
import { injectStrip, renderState, removeStrip } from '../ui.js'

describe('ui', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="player"></div>'
    removeStrip()
  })

  it('injectStrip вставляет полоску после #player', () => {
    injectStrip(() => {})
    const strip = document.getElementById('yt-translator-strip')
    expect(strip).not.toBeNull()
    expect(strip?.previousElementSibling?.id).toBe('player')
  })

  it('renderState idle показывает кнопку перевода', () => {
    injectStrip(() => {})
    renderState('idle', { onTranslate: () => {} })
    const strip = document.getElementById('yt-translator-strip')!
    expect(strip.textContent).toContain('Перевести на русский')
  })

  it('renderState loading показывает спиннер и время', () => {
    injectStrip(() => {})
    renderState('loading', { remainingTime: 42 })
    const strip = document.getElementById('yt-translator-strip')!
    expect(strip.textContent).toContain('42')
  })

  it('renderState loading без remainingTime показывает общий текст', () => {
    injectStrip(() => {})
    renderState('loading', {})
    const strip = document.getElementById('yt-translator-strip')!
    expect(strip.textContent).toContain('Переводим')
  })

  it('renderState ready показывает статус дубляжа', () => {
    injectStrip(() => {})
    renderState('ready', { onDisable: () => {} })
    const strip = document.getElementById('yt-translator-strip')!
    expect(strip.textContent).toContain('RU дубляж')
  })

  it('renderState error показывает кнопку повтора', () => {
    injectStrip(() => {})
    renderState('error', { onRetry: () => {} })
    const strip = document.getElementById('yt-translator-strip')!
    expect(strip.textContent).toContain('Повторить')
  })

  it('removeStrip удаляет элемент из DOM', () => {
    injectStrip(() => {})
    removeStrip()
    expect(document.getElementById('yt-translator-strip')).toBeNull()
  })
})
