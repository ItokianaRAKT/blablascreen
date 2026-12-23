import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        sidepanel: "sidepanel.html",
        offscreen: "offscreen.html",
        background: "src/background.ts",
      },
      // manifest.json refers to background.js by a fixed name.
      output: { entryFileNames: "[name].js" },
    },
  },
});
