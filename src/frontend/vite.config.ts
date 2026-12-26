/// <reference types="vitest/config" />
import { execSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * Path the site is served from: "/" locally, "/<repo>/" on GitHub Pages.
 * The Pages workflow sets BASE_PATH; room links (<base><ROOM>) need an absolute base.
 */
function basePath(): string {
  const raw = (process.env.BASE_PATH ?? '').trim().replace(/^\/+|\/+$/g, '')
  return raw ? `/${raw}/` : '/'
}

/**
 * GitHub Pages has no URL rewriting: it answers unknown paths such as /<repo>/K7M2Q with 404.html.
 * Making 404.html a copy of index.html lets the app start there and read the room from the URL.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    writeBundle(options) {
      const dir = options.dir!
      copyFileSync(join(dir, 'index.html'), join(dir, '404.html'))
    },
  }
}

/** Latest git tag, shown on the home page; "dev" when there is none (or no git). */
function gitTag(): string {
  try {
    return execSync('git describe --tags --abbrev=0', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return 'dev'
  }
}

export default defineConfig({
  base: basePath(),
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(gitTag()),
  },
  plugins: [vue(), spaFallback()],
  test: {
    environment: 'node',
  },
})
