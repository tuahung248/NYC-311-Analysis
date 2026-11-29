import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("/node_modules/react/") ||
            id.includes("/node_modules/react-dom/") ||
            id.includes("/node_modules/react-router-dom/")
          ) {
            return "react";
          }
          if (id.includes("/node_modules/recharts/")) {
            return "recharts";
          }
          if (
            id.includes("/node_modules/@radix-ui/") ||
            id.includes("/node_modules/cmdk/") ||
            id.includes("/node_modules/@phosphor-icons/react/") ||
            id.includes("/node_modules/@tanstack/react-table/")
          ) {
            return "ui";
          }
          if (id.includes("monthlyTrend.json")) {
            return "trend-data";
          }
        },
      },
    },
  },
});
