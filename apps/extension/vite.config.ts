import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The polyfill needs a document, which the service worker does not have.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        sidepanel: "sidepanel.html",
        offscreen: "offscreen.html",
        background: "src/background.ts",
        content: "src/content.ts",
      },
      // manifest.json and background.ts refer to scripts by a fixed name.
      output: { entryFileNames: "[name].js" },
    },
  },
});
