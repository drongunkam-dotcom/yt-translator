# yt-translator

YouTube video translator with Russian audio dubbing. Injects a control strip into YouTube pages and plays a synchronized Russian dub via [vot.js](https://github.com/FOSWLY/vot.js).

## Architecture

```
userscript (Tampermonkey)  ──→  backend (Fastify + vot.js)
     ui.ts / player.ts              /translate  /status  /audio
     observer.ts / main.ts          jobManager  audioCache
```

- **Userscript** — injects a strip under the YouTube player, requests translation, polls status, plays audio
- **Backend** — calls Yandex translation API via vot.js, caches audio files, serves them over HTTP

## Requirements

- Node.js 18+
- Tampermonkey browser extension

## Setup

### Backend

```bash
cd backend
npm install
npm run dev
```

Server starts at `http://localhost:3000`.

### Userscript

```bash
cd userscript
npm install
npm run build
```

Copy `userscript/dist/yt-translator.user.js` into Tampermonkey editor and save.

### Browser

Allow insecure content for YouTube (required for HTTP audio from localhost):

**Edge:** `edge://settings/privacy/sitePermissions/allPermissions/insecureContent` → Add `https://www.youtube.com`

### VPN (if YouTube is blocked in your region)

Add `translate.api.voicetech.yandex.net` to your VPN's direct (bypass) rules so the backend can reach Yandex without going through the VPN tunnel.

## Usage

1. Start the backend: `cd backend && npm run dev`
2. Open any YouTube video
3. Click **Перевести на русский** in the strip below the player
4. Wait for translation — strip switches to **RU дубляж** state
5. Use the **Оригинал** slider to mix original audio volume
6. Click **Выкл** to stop

## Tests

```bash
# Backend (24 tests)
cd backend && npm test

# Userscript (19 tests)
cd userscript && npm test
```

## Notes

- Translation is available only for videos indexed by Yandex — not all videos are supported
- Audio is cached on disk; repeat visits to the same video load instantly
