import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Geliştirmede /api ve /ws istekleri FastAPI sunucusuna yönlendirilir.
// "localhost" yerine 127.0.0.1: Windows'ta Node localhost'u IPv6'ya (::1) çevirir, uvicorn ise IPv4'te dinler.
const backend = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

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
