let currentUrl = location.href

export function startObserver(onNavigate: (newUrl: string) => void): void {
  window.addEventListener('yt-navigate-finish', () => {
    const newUrl = location.href
    if (newUrl !== currentUrl) {
      currentUrl = newUrl
      onNavigate(newUrl)
    }
  })
}
