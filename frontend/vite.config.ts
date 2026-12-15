import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Geliştirmede /api ve /ws istekleri FastAPI sunucusuna yönlendirilir.
const backend = process.env.BACKEND_URL ?? "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": backend,
      "/ws": { target: backend.replace("http", "ws"), ws: true },
    },
  },
});
