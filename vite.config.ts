import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    // Load env file based on `mode` in the current working directory.
    // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
    const env = loadEnv(mode, process.cwd(), '');

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      // FIX 1: Explicitly tell Vite to build to the "dist" folder
      // This prevents the "No Output Directory" error on Vercel
      build: {
        outDir: 'dist',
      },
      define: {
        // FIX 2: The "Shotgun" approach.
        // It checks if you named it GEMINI_API_KEY, OR GOOGLE_API_KEY, OR VITE_API_KEY.
        // It uses whichever one it finds first.
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.VITE_API_KEY || env.API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.VITE_API_KEY || env.API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
}); //update