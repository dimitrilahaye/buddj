import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { loadEnv, type Plugin } from 'vite';
import { contentSecurityPolicyPlugin } from './src/build/content-security-policy.js';

/**
 * `vite --mode capture` : sert la vraie app avec des données fictives en mémoire (src/capture/entry.ts),
 * pour les captures d'écran du site. Dev uniquement, le build garde src/main.ts.
 */
function captureEntry(): Plugin {
  return {
    name: 'buddj-capture-entry',
    apply: 'serve',
    transformIndexHtml: (html) => html.replace('/src/main.ts', '/src/capture/entry.ts'),
  };
}

/** L'URL de l'API entre dans la CSP : sans elle, le build échoue plutôt que de bloquer l'app en prod. */
function apiUrlForBuild(mode: string): string {
  const apiUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL;
  if (!apiUrl) {
    throw new Error('VITE_API_URL est requis pour construire la CSP');
  }
  return apiUrl;
}

export default defineConfig(({ mode, command }) => ({
  root: '.',
  publicDir: 'public',
  test: {
    environment: 'happy-dom',
  },
  server: {
    port: 3847,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: 'index.html',
      },
    },
  },
  plugins: [
    ...(mode === 'capture' ? [captureEntry()] : []),
    ...(command === 'build' ? [contentSecurityPolicyPlugin({ apiUrl: apiUrlForBuild(mode) })] : []),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Buddj!',
        short_name: 'Buddj!',
        description: 'Gestion de budget',
        theme_color: '#ed8002',
        background_color: '#1a1b24',
        display: 'standalone',
        dir: 'ltr',
        lang: 'fr',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon512_maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/icon512_rounded.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- conflit de types Vite (projet) vs Vitest (plugins)
  ] as any,
}));
