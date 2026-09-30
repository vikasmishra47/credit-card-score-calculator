import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The gateway CORS filter rejects any Origin other than its placeholder.
// Drop Origin on the way through so proxied writes are treated as server-side calls.
function gatewayProxy() {
  return {
    target: 'http://localhost:8080',
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  }
}

// Browser calls stay on the Vite origin. The dev server forwards them to the gateway.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/users': gatewayProxy(),
      '/score': gatewayProxy(),
    },
  },
})
