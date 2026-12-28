import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // Only for "npm run dev". In Docker, the backend serves the built page itself.
    proxy: { "/api": "http://localhost:4000", "/graphql": "http://localhost:4000" },
    fs: { allow: [".."] }, // the page imports ../shared
  },
});
