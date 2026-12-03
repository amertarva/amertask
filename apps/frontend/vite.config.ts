import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backendTarget = env.VITE_BACKEND_TARGET || "http://localhost:3000";

  return {
    plugins: [tailwindcss(), svelte()],
    resolve: {
      alias: {
        $lib: resolve(import.meta.dirname, "src/lib"),
        "@": resolve(import.meta.dirname, "src"),
      },
    },
    server: {
      port: 3001,
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  };
});
