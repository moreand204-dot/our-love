import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  // يقبل متغيرات تكامل Supabase في Vercel (NEXT_PUBLIC_*) إلى جانب VITE_*
  envPrefix: ['VITE_', 'NEXT_PUBLIC_SUPABASE_'],
})
