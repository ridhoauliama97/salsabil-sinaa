import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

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
    plugins: [react()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    build: {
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
