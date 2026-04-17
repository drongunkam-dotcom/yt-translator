export type UIState = 'idle' | 'loading' | 'ready' | 'error'

export interface UIOptions {
  onTranslate?: () => void
  onDisable?: () => void
  onRetry?: () => void
  remainingTime?: number
}

let strip: HTMLDivElement | null = null

export function injectStrip(onTranslate: () => void): void {
  const anchor = document.querySelector<HTMLElement>('#below, #primary-inner')
  if (!anchor) throw new Error('YouTube player не найден')

  strip = document.createElement('div')
  strip.id = 'yt-translator-strip'
  strip.style.cssText = [
    'display:flex',
    'align-items:center',
    'gap:12px',
    'padding:8px 16px',
    'background:#0f0f0f',
    'border-bottom:1px solid #272727',
    'font-family:Roboto,Arial,sans-serif',
    'font-size:14px',
    'color:#fff',
    'box-sizing:border-box',
    'width:100%',
  ].join(';')

  anchor.insertAdjacentElement('beforebegin', strip)

  renderState('idle', { onTranslate })
}

export function renderState(state: UIState, opts: UIOptions = {}): void {
  if (!strip) return
  strip.replaceChildren()

  if (state === 'idle') {
    const btn = makeButton('Перевести на русский', '#ff0000', opts.onTranslate)
    strip.appendChild(btn)
  }

  if (state === 'loading') {
    const label = document.createElement('span')
    label.textContent = opts.remainingTime
      ? `⏳ Переводим... ~${opts.remainingTime} сек`
      : '⏳ Переводим...'
    strip.appendChild(label)
  }

  if (state === 'ready') {
    const dot = document.createElement('span')
    dot.textContent = '● RU дубляж'
    dot.style.color = '#ff4444'

    const volWrap = document.createElement('label')
    volWrap.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:13px;color:#aaa'
    volWrap.textContent = 'Оригинал '

    const slider = document.createElement('input')
    slider.type = 'range'
    slider.min = '0'
    slider.max = '100'
    slider.value = '20'
    slider.style.width = '80px'
    slider.addEventListener('input', () => {
      const video = document.querySelector<HTMLVideoElement>('video')
      if (video) video.volume = parseInt(slider.value, 10) / 100
    })
    volWrap.appendChild(slider)

    const offBtn = makeButton('Выкл', '#272727', opts.onDisable)
    offBtn.style.marginLeft = '8px'

    strip.append(dot, volWrap, offBtn)
  }

  if (state === 'error') {
    const msg = document.createElement('span')
    msg.textContent = '⚠ Ошибка перевода'
    msg.style.color = '#ff4444'

    const retryBtn = makeButton('Повторить', '#272727', opts.onRetry)
    retryBtn.style.marginLeft = '8px'

    strip.append(msg, retryBtn)
  }
}

export function removeStrip(): void {
  strip?.remove()
  strip = null
}

function makeButton(text: string, bg: string, onClick?: () => void): HTMLButtonElement {
  const btn = document.createElement('button')
  btn.textContent = text
  btn.style.cssText = [
    `background:${bg}`,
    'color:#fff',
    'border:none',
    'padding:6px 14px',
    'border-radius:2px',
    'cursor:pointer',
    'font-size:13px',
    'font-family:inherit',
  ].join(';')
  if (onClick) btn.addEventListener('click', onClick)
  return btn
}
