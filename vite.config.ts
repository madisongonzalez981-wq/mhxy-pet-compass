import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { handleCbgLink } from "./server/cbg-link.ts";

function cbgLinkReader(): Plugin {
  const install = (middlewares: { use: (path: string, handler: typeof handleCbgLink) => void }) =>
    middlewares.use("/api/cbg-link", handleCbgLink);
  return {
    name: "cbg-link-reader",
    configureServer(server) {
      install(server.middlewares);
    },
    configurePreviewServer(server) {
      install(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), cbgLinkReader()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
});
