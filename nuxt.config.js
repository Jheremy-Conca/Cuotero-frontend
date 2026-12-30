// Cuotero web: PWA móvil (SPA) desplegada en Cloudflare Pages.
import { rm, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  ssr: false, // SPA: la sesión vive en el navegador (Supabase Auth) y funciona offline como PWA
  devtools: { enabled: false },
  modules: ['shadcn-nuxt', '@vite-pwa/nuxt'],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  shadcn: { prefix: '', componentDir: './app/components/ui' },

  runtimeConfig: {
    public: {
      // NUXT_PUBLIC_API_URL, NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_ANON_KEY
      apiUrl: 'http://localhost:8787',
      supabaseUrl: '',
      supabaseAnonKey: '',
    },
  },

  // SPA estática en Cloudflare Pages (las variables NUXT_PUBLIC_* se leen al construir)
  nitro: { preset: 'cloudflare_pages_static' },
  hooks: {
    // Se deja el 404.html (la misma app, como 200.html): así Cloudflare Pages responde 404 cuando falta un
    // archivo de /_app/. Antes (sin 404.html, "modo SPA") respondía la página con 200, y el navegador y la PWA
    // guardaban esa respuesta como si fuera el archivo: la app quedaba rota con "Failed to fetch dynamically
    // imported module" aunque se recargara. Las rutas como /clientes/12 responden 404 pero con la app, que
    // abre bien (y con la PWA instalada ni siquiera se piden a la red).
    'nitro:init'(nitro) {
      nitro.hooks.hook('compiled', async () => {
        await rm(join(nitro.options.output.publicDir, '_redirects'), { force: true });
        // Por si algo igual queda guardado mal: los archivos se revalidan en vez de "immutable" por un año
        // (la PWA ya los guarda aparte para funcionar sin señal, así que no se pierde velocidad).
        const cabeceras = join(nitro.options.output.publicDir, '_headers');
        const texto = await readFile(cabeceras, 'utf8').catch(() => '');
        await writeFile(cabeceras, texto.replace(/max-age=\d+, immutable/gi, 'max-age=0, must-revalidate'));
      });
    },
  },

  app: {
    // Antes era /_nuxt/: se cambió para que los navegadores que guardaron una respuesta equivocada
    // (ver el hook de arriba) pidan direcciones nuevas y se arreglen solos.
    buildAssetsDir: '/_app/',
    head: {
      htmlAttrs: { lang: 'es-PE' },
      title: 'Cuotero',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content' },
        { name: 'theme-color', content: '#14532d' },
        { name: 'description', content: 'Cobranza por cuotas de Comercial Flores' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Cuotero — Cobranza',
      short_name: 'Cuotero',
      description: 'A quién cobrar hoy',
      lang: 'es-PE',
      start_url: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#f8faf8',
      theme_color: '#14532d',
      icons: [
        { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    generateSW: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
  },
});
