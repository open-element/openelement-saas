/**
 * OpenElement SaaS (#983): first-party core consumer product. The layout is
 * the `app/layout.tsx` convention module (no option here), DSD-first SSR,
 * deployed through the Nitro cloudflare_module output (see
 * `pnpm nitro:build-workers`). The notes route renders at request time
 * (session-aware); the home page is prerendered.
 */
import { openElement } from '@openelement/router/vite';
import { defineConfig } from 'vite';

const origin = process.env.APP_ORIGIN;
if (origin) {
  const url = new URL(origin);
  if (url.origin !== origin || !(url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === 'localhost'))) {
    throw new Error('APP_ORIGIN must be an exact secure origin');
  }
}

export default defineConfig({
  base: '/',
  oxc: {
    jsx: {
      runtime: 'automatic',
      importSource: '@openelement/element',
    },
  },
  plugins: [
    ...openElement({
      routesDir: 'app/routes',
      islandsDir: 'app/islands',
      head: {
        title: 'openElement Workspace',
        description: 'Track studio projects, assign team members and review client deliverables in a local workspace. Explore the openElement full-stack SaaS example.',
        favicon: '/mark.svg',
        stylesheets: ['/workspace.css'],
      },
      build: {
        // Realtime's Phoenix/WebSocket protocol plus the bounded REST
        // reconciliation fallback are the only client data runtimes. Keep
        // the ceiling tight so a future accidental reintroduction of the
        // full supabase-js client (249 KB before the direct realtime-js
        // import) fails visibly; the aggregate ceiling remains unchanged.
        manifestBudget: { islandKB: 102, totalJsKB: 120 },
      },
      middleware: {
        use: ['./app/middleware/private-pages.ts'],
        corsOrigin: origin
          ? [origin]
          : ['http://localhost:4173', 'http://127.0.0.1:4173'],
      },
    }),
  ],
});
