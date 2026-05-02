import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const coreApiTarget = process.env.VITE_CORE_API_TARGET || 'http://localhost:4000'
const kycApiTarget = process.env.VITE_KYC_API_TARGET || 'http://localhost:4002'

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: true,
    port: 5174,
    allowedHosts:true,
     proxy: {
      '/api/kyc': {
        target: kycApiTarget,
        changeOrigin: true,
      },
        '/api/i18n': {
          target: kycApiTarget,
          changeOrigin: true,
        },
      '/api': {
        target: coreApiTarget,
        changeOrigin: true,
      },
      '/socket.io': {
        target: coreApiTarget,
        ws: true, // VERY IMPORTANT for socket
      }
    }
  },
  
  plugins: [
   tailwindcss(), react()],
})
