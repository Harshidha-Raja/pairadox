import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import mapsLink from './api/maps-link.js'

function mountMapResolver(server) {
  server.middlewares.use('/api/maps-link', mapsLink)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'listing-map-links',
    configureServer: mountMapResolver,
    configurePreviewServer: mountMapResolver,
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three-vendor'
          if (id.includes('node_modules/framer-motion')) return 'motion-vendor'
        },
      },
    },
  },
})
