import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "dioxus-audio-demo",
    compatibilityDate: "2026-07-16",
    workersDev: true,
    previewUrls: true,
    domains: ["audio-demo.dioxus.cc"],
    assets: {
      notFoundHandling: "single-page-application",
    },
  },
});
