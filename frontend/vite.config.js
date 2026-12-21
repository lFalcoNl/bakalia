// vite.config.js
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default ({ mode }) => {
  // зчитаємо всі змінні з .env(.development/.production)
  const env = loadEnv(mode, process.cwd(), '')
  return defineConfig({
    plugins: [react()],
    define: {
      // створюємо глобальну константу __BACKEND_URL__
      __BACKEND_URL__: JSON.stringify(env.BACKENDURL),
      // Backup copy of the API (Vercel), used when the main server does not answer.
      // Set BACKUP_BACKENDURL to change it, or to an empty value to turn it off.
      __BACKUP_BACKEND_URL__: JSON.stringify(
        env.BACKUP_BACKENDURL ?? (mode === 'production' ? 'https://bakalia-api.vercel.app/api' : '')
      )
    }
  })
}
