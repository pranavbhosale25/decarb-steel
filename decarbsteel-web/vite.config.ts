/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Allow access through Cloudflare quick tunnels (random *.trycloudflare.com
// hostname on each run). A leading-dot entry allows the domain + all subdomains.
const tunnelHosts = ['.trycloudflare.com']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: tunnelHosts,
  },
  preview: {
    allowedHosts: tunnelHosts,
  },
  test: {
    // Engine tests are pure functions — no DOM needed, so the default node
    // environment keeps them fast.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
