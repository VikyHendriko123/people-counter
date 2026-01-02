import { defineConfig } from "vite";
import { visualizer } from "rollup-plugin-visualizer";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const __dirname = path.resolve();

export default defineConfig({
  plugins: [react(), visualizer({ open: false })],
  base: "./",
  server: {
    host: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "/src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("moment")) return "moment";
            if (id.includes("chart.js")) return "chart";
            if (id.includes("exceljs")) return "exceljs";
            if (id.includes("lottie-web")) return "lottie";
            if (id.includes("react-toastify")) return "toastify";
            if (id.includes("@fingerprintjs")) return "fingerprint";
            if (id.includes("axios")) return "axios";
            return "vendor";
          }
        },
      },
    },
  },
});
