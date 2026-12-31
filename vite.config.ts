import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          supabase: ["@supabase/supabase-js"],
          state: ["zustand", "immer"],
          validation: ["zod"],
          "motion-core": [
            "./src/domain/motion/types.ts",
            "./src/domain/motion/schema.ts",
            "./src/domain/motion/lifecycle.ts",
            "./src/domain/motion/conflicts.ts",
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
