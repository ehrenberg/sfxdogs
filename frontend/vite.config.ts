import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { readColorToken } from './build/designTokens.ts'
import { securityHeaders } from './build/securityHeaders.ts'
import { sfxIcons } from './build/sfxIcons.ts'
import { themeColorMeta } from './build/themeColorMeta.ts'

const designDir = fileURLToPath(new URL('../design', import.meta.url))
const sun = readColorToken(`${designDir}/tokens.json`, 'sun')
const packageJson: unknown = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
)

function readVersion(value: unknown): string {
  if (typeof value === 'object' && value !== null && 'version' in value) {
    const version = value.version
    if (typeof version === 'string') {
      return version
    }
  }
  throw new Error('package.json hat keine Version')
}

const previewApiTarget = process.env.SFX_API_TARGET

export default defineConfig({
  plugins: [
    sfxIcons(),
    vue(),
    themeColorMeta(sun),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
      },
      manifest: {
        id: '/',
        name: 'SFX Dogs',
        short_name: 'SFX Dogs',
        description: 'Trainingstagebuch für Menschen mit reaktiven Hunden.',
        lang: 'de',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: sun,
        background_color: sun,
        share_target: {
          action: '/teilen',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'pwa-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@design': designDir,
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(readVersion(packageJson)),
  },
  server: {
    fs: {
      allow: ['.', designDir],
    },
    proxy: {
      '/api': process.env.SFX_API_TARGET ?? 'http://php:8000',
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    headers: { ...securityHeaders },
    ...(previewApiTarget === undefined ? {} : { proxy: { '/api': previewApiTarget } }),
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    setupFiles: ['tests/unit/setup.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,vue}', 'build/**/*.ts'],
      exclude: ['src/app/main.ts', 'src/sw.ts', 'src/**/*.d.ts'],
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
})
