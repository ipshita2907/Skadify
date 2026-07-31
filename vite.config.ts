import { defineConfig } from "vite";
import type { Connect } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// server is plain JS (no type declarations); only used as dev middleware
// @ts-ignore
import apiApp from "./server/index.js";

// Runs the Express API in-process as dev middleware — one server, one port, so
// it can never collide with another instance on a fixed API port (3001).
function apiMiddleware() {
  return {
    name: "curio-api",
    configureServer(server: { middlewares: Connect.Server }) {
      server.middlewares.use(apiApp as unknown as Connect.NextHandleFunction);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiMiddleware()],
  // Web port comes from the harness (PORT); fall back to 5173 for local dev.
  server: { port: Number(process.env.PORT) || 5173 },
});
