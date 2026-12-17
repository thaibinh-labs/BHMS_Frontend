/// <reference types="vitest" />
/// <reference types="vite/client" />

import { rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import viteTsconfigPaths from 'vite-tsconfig-paths';

// recharts and the packages only it pulls in (ADR-009).
const chartVendors =
  /^(recharts|victory-vendor|d3-.+|internmap|es-toolkit|decimal\.js-light|eventemitter3|immer|reselect|redux|redux-thunk|react-redux|@reduxjs\/toolkit)$/;

let outputDirectory: string;
let apiUrl: string | undefined;
let contentSecurityPolicy: string | undefined;

// Azure Static Web Apps serves these headers; the CSP matches the page's meta tag.
const staticWebAppConfig = (policy: string) => ({
  navigationFallback: {
    rewrite: '/index.html',
    exclude: ['/assets/*', '/brand/*'],
  },
  globalHeaders: {
    // frame-ancestors is ignored in a meta tag, so only the header can set it.
    'Content-Security-Policy': `${policy}; frame-ancestors 'none'`,
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  },
});

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    viteTsconfigPaths(),
    {
      name: 'exclude-production-mock-worker',
      apply: 'build',
      configResolved(config) {
        outputDirectory = resolve(config.root, config.build.outDir);
      },
      async closeBundle() {
        await rm(resolve(outputDirectory, 'mockServiceWorker.js'), {
          force: true,
        });
      },
    },
    {
      name: 'content-security-policy',
      apply: 'build',
      configResolved(config) {
        apiUrl = config.env.VITE_APP_API_URL;
      },
      transformIndexHtml(_html, { filename }) {
        // Storybook builds through this config, and its pages need inline scripts.
        if (!filename.endsWith('index.html')) return [];
        if (!apiUrl || !/^https?:\/\//.test(apiUrl) || !URL.canParse(apiUrl))
          throw new Error(
            'VITE_APP_API_URL must be an absolute URL for the production build ' +
              '(copy .env.example to .env). The Content Security Policy needs its origin.',
          );

        contentSecurityPolicy = [
          "default-src 'self'",
          "script-src 'self'",
          // UI libraries inject style elements at runtime.
          "style-src 'self' 'unsafe-inline'",
          "font-src 'self'",
          "img-src 'self' data:",
          `connect-src 'self' ${new URL(apiUrl).origin}`,
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ');

        return [
          {
            tag: 'meta',
            injectTo: 'head-prepend',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: contentSecurityPolicy,
            },
          },
        ];
      },
      async closeBundle() {
        if (!contentSecurityPolicy) return;
        await writeFile(
          resolve(outputDirectory, 'staticwebapp.config.json'),
          `${JSON.stringify(staticWebAppConfig(contentSecurityPolicy), null, 2)}\n`,
        );
      },
    },
  ],
  // Scan and transform every source file at startup, so parallel e2e workers don't
  // hit a cold server or a mid-test reload when Vite finds a new dependency.
  optimizeDeps: {
    entries: [
      'index.html',
      'src/**/*.tsx',
      '!src/**/*.{test,stories}.tsx',
      // Test harnesses import msw/node, which has no browser build and fails the scan.
      '!src/**/__tests__/**',
    ],
  },
  server: {
    port: 3000,
    warmup: {
      clientFiles: [
        './src/main.tsx',
        './src/app/routes/**/*.tsx',
        // Route tests import msw/node, which has no browser build.
        '!./src/app/routes/**/*.test.tsx',
      ],
    },
  },
  preview: {
    port: 3000,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/testing/setup-tests.ts',
    sequence: { hooks: 'list' },
    pool: 'threads',
    testTimeout: 15_000,
    hookTimeout: 30_000,
    exclude: ['**/node_modules/**', '**/e2e/**'],
    coverage: {
      include: ['src/**'],
      // The L0 baseline (2026-11-08), rounded down. Raise these as coverage grows.
      thresholds: { lines: 87, statements: 87, branches: 89, functions: 84 },
    },
  },
  build: {
    rollupOptions: {
      output: {
        experimentalMinChunkSize: 3500,
        // Vendors change rarely, so app releases keep them cached in the browser.
        manualChunks: (id) => {
          const name = /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(
            id.replaceAll('\\', '/'),
          )?.[1];
          if (!name) return undefined;
          if (
            ['react', 'react-dom', 'react-router', 'scheduler'].includes(name)
          )
            return 'vendor-react';
          if (['i18next', 'react-i18next'].includes(name)) return 'vendor-i18n';
          // Only the chart wrappers import these, so the chunk loads with the first chart.
          if (chartVendors.test(name)) return 'vendor-charts';
          if (name === 'zod') return 'vendor-zod';
          if (['axios', '@tanstack/react-query'].includes(name))
            return 'vendor-data';

          return undefined;
        },
      },
    },
  },
});
