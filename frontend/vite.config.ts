import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Porta fixa 5173: e o endereco que o CORS do back-end libera
// para o desenvolvimento local.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
})
