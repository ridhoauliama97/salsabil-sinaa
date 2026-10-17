import { defineConfig } from "vitest/config";
import { loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

/**
 * Inline the app's single stylesheet into `index.html` (SPEC §7).
 *
 * The CSS is small and would otherwise cost a render-blocking round trip, which
 * is exactly what Lighthouse's FCP model charges — inlining removes a whole
 * dependency level from the critical path. The asset is deleted so it is not
 * shipped twice; `cssCodeSplit: false` below keeps dynamic chunks from keeping
 * a preload reference to the deleted file.
 */
function inlineCss(): Plugin {
  return {
    name: "salsabil:inline-css",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const html = Object.values(bundle).find(
        (output) => output.type === "asset" && output.fileName.endsWith(".html"),
      );
      if (!html || html.type !== "asset") return;

      const source = String(html.source);
      const link = source.match(/<link[^>]*href="\/([^"]+\.css)"[^>]*>/);
      if (!link) return;

      const css = bundle[link[1]];
      if (!css || css.type !== "asset") return;

      html.source = source.replace(link[0], `<style>${String(css.source)}</style>`);
      delete bundle[link[1]];
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    // Bind ke semua interface dan ikuti PORT dari .env agar dev server
    // dapat diakses dari jaringan lokal (LAN): http://<ip-lan>:<PORT>.
    // strictPort sengaja tidak diset — bila 5173 dipakai app lain (Laravel
    // Sail di mesin ini), Vite naik ke port berikutnya otomatis.
    server: {
      host: true,
      port: Number(env.PORT) || 5173,
    },
    plugins: [react(), inlineCss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    build: {
      // One stylesheet for the whole SPA, inlined into the HTML by the plugin
      // above; a split would only leave dynamic chunks preloading a file that
      // no longer exists.
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          // Keep the heavy, rarely-changing deps in their own long-lived chunks so
          // app-code changes don't invalidate them in browser caches.
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            // Check react-query first: its id also contains "react".
            if (id.includes("@tanstack")) return "query";
            if (
              /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(
                id,
              )
            ) {
              return "vendor";
            }
          },
        },
      },
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      css: true,
    },
  };
});
