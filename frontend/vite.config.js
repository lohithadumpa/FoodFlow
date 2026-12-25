import react from '@vitejs/plugin-react';
import process from 'node:process';
import { defineConfig, loadEnv } from 'vite';

// Local dev/preview proxy target. Production builds never use this; they call
// the deployed backend directly via VITE_API_URL.
const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET || 'http://localhost:8080';

function isLocalHost(hostname) {
  return ['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(hostname.toLowerCase());
}

function validateVercelApiUrl(apiUrl) {
  const value = (apiUrl || '').trim();
  if (!value) {
    throw new Error(
      'VITE_API_URL is not set. Add VITE_API_URL to your Vercel project environment variables '
        + '(Production and Preview) pointing to your deployed Spring Boot backend, then redeploy.',
    );
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(
      `VITE_API_URL="${value}" is not a valid URL. Use the public URL of your deployed backend, e.g. https://your-backend.onrender.com.`,
    );
  }

  const host = parsed.hostname.toLowerCase();
  const placeholder =
    host === 'example.com' || host.endsWith('.example') || host.includes('your-backend');
  if (!['http:', 'https:'].includes(parsed.protocol) || isLocalHost(host) || placeholder) {
    throw new Error(
      'VITE_API_URL must be the public http(s) URL of your deployed Spring Boot backend — not localhost or a placeholder URL.',
    );
  }
  return value;
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiUrl = (process.env.VITE_API_URL || env.VITE_API_URL || '').trim();

  if (command === 'build') {
    if (process.env.VERCEL === '1') {
      validateVercelApiUrl(apiUrl);
    } else if (!apiUrl) {
      console.warn(
        '[FoodFlow] VITE_API_URL is not set for this production build. '
          + 'Configure it before deploying or production API requests will fail.',
      );
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: devProxyTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        '/api': {
          target: devProxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
