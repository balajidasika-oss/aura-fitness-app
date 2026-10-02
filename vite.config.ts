import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const serviceWorkerPrecache: Plugin = {
  name: 'lifesync-service-worker-precache',
  apply: 'build',
  async writeBundle(options, bundle) {
    const workerPath = resolve(options.dir ?? 'dist', 'sw.js')
    let source: string
    try {
      source = await readFile(workerPath, 'utf8')
    } catch (error) {
      throw new Error('The public service worker must be present in the production build.', { cause: error })
    }
    const assetNames = Object.keys(bundle)
      .filter((fileName) => fileName.startsWith('assets/'))
      .map((fileName) => `/${fileName}`)
    const versionInput = Object.entries(bundle)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([fileName, output]) => `${fileName}:${output.type === 'chunk' ? output.code : String(output.source)}`)
      .join('\n')
    const cacheVersion = createHash('sha256').update(versionInput).digest('hex').slice(0, 12)
    const precacheMarker = '"__LIFESYNC_PRECACHE_ASSETS__"'
    const versionMarker = '__LIFESYNC_CACHE_VERSION__'
    if (!source.includes(precacheMarker) || !source.includes(versionMarker)) {
      throw new Error('A service worker build placeholder was not found.')
    }
    const patchedWorker = source
      .replace(precacheMarker, JSON.stringify(assetNames))
      .replace(versionMarker, cacheVersion)
    await writeFile(workerPath, patchedWorker)
    if (patchedWorker === source || patchedWorker.includes(versionMarker) || patchedWorker.includes(precacheMarker)) {
      throw new Error('The public service worker must be present in the production build.')
    }
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    serviceWorkerPrecache,
  ],
  server: {
    port: 5173,
    host: true,
  },
})
