// vite.config.mjs
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Setting the server port to 5173, as seen in your logs
  server: { 
    port: 5173 
  }
})