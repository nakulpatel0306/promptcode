import { copyFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// GitHub Pages has no rewrites: an unknown path like /promptcode/problems/x gets 404.html,
// so a copy of the app there lets BrowserRouter take over on deep links and refreshes.
const spaFallback = (): Plugin => {
  let outDir = 'dist'
  return {
    name: 'spa-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    async closeBundle() {
      await copyFile(`${outDir}/index.html`, `${outDir}/404.html`)
    },
  }
}

// Production builds are served from https://nakulpatel0306.github.io/promptcode/; dev stays at /
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/promptcode/' : '/',
  plugins: [react(), spaFallback()],
}))
