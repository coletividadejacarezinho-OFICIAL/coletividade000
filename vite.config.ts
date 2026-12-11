// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

// Nitro/Vite 8 stages public files separately from the configured Workbox output.
// Keep the generated worker and its imported scripts together in both deployment layouts.
function stageShareWorker(): Plugin {
  return {
    name: "coletividade-stage-share-worker",
    apply: "build",
    closeBundle: {
      order: "post",
      sequential: true,
      handler() {
        const workerDir = "dist/client";
        const publicDir = ".output/public";
        mkdirSync(workerDir, { recursive: true });
        for (const asset of ["whatsapp-share-worker.js", "manifest.webmanifest"]) {
          copyFileSync(join("public", asset), join(workerDir, asset));
          if (existsSync(publicDir)) copyFileSync(join("public", asset), join(publicDir, asset));
        }
        if (existsSync(publicDir) && existsSync(join(workerDir, "sw.js"))) {
          for (const asset of readdirSync(workerDir).filter(name => name === "sw.js" || /^workbox-.*\\.js$/.test(name))) {
            copyFileSync(join(workerDir, asset), join(publicDir, asset));
          }
        }
      },
    },
  };
}

// Changes every build so the cached start page ("/") refreshes after each publish.
const BUILD_ID = new Date().toISOString();

export default defineConfig({
  vite: { define: { __APP_BUILD_TIME__: JSON.stringify(BUILD_ID) } },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  plugins: [
    // Offline support for the installed app. The manifest is a static file in public/;
    // registration happens only through src/lib/pwa.ts (never in dev or Lovable preview).
    VitePWA({
      strategies: "generateSW",
      // Explicit user action while open; waiting releases activate on the next launch.
      // autoUpdate forces skipWaiting and would interrupt a spin/recording.
      registerType: "prompt",
      injectRegister: null,
      manifest: false,
      filename: "sw.js",
      // Lovable builds always publish the browser files from dist/client.
      outDir: "dist/client",
      devOptions: { enabled: false },
      workbox: {
        globPatterns: ["**/*.{js,css,webp,png,svg,ico,woff2,webmanifest}"],
        navigateFallback: null,
        additionalManifestEntries: [{ url: "/", revision: BUILD_ID }],
        cleanupOutdatedCaches: true,
        // Receive shared files locally before any server request.
        importScripts: ["/whatsapp-share-worker.js"],
        clientsClaim: false,
        skipWaiting: false,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            // Pages: always try the network first; offline falls back to the cached start page.
            urlPattern: ({ request, url }) =>
              request.mode === "navigate" &&
              !url.pathname.startsWith("/~oauth") &&
              !url.pathname.startsWith("/api"),
            handler: "NetworkFirst",
            options: {
              cacheName: "pages",
              networkTimeoutSeconds: 4,
              precacheFallback: { fallbackURL: "/" },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.origin === "https://fonts.googleapis.com" ||
              url.origin === "https://fonts.gstatic.com",
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "google-fonts",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
    stageShareWorker(),
  ],
});
