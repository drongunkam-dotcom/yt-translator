import esbuild from 'esbuild'

const watch = process.argv.includes('--watch')

const TAMPERMONKEY_BANNER = `// ==UserScript==
// @name         YouTube Video Translator
// @namespace    http://tampermonkey.net/
// @version      0.1
// @description  Russian audio dubbing for YouTube via Yandex
// @author       local
// @match        https://www.youtube.com/watch*
// @grant        GM_xmlhttpRequest
// @connect      localhost
// @run-at       document-idle
// ==/UserScript==
`

const ctx = await esbuild.context({
  entryPoints: ['src/main.ts'],
  bundle: true,
  outfile: 'dist/yt-translator.user.js',
  platform: 'browser',
  target: 'es2020',
  format: 'iife',
  banner: { js: TAMPERMONKEY_BANNER },
  logLevel: 'info',
})

if (watch) {
  await ctx.watch()
  console.log('Watching for changes...')
} else {
  await ctx.rebuild()
  await ctx.dispose()
}
