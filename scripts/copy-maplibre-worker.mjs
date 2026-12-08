// MapLibre's background worker can't be located by the Next.js bundler,
// so we serve it from /public. Runs after `npm install` so versions always match.
import { copyFileSync, mkdirSync, existsSync } from "node:fs";

const src = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
if (!existsSync(src)) {
  console.warn("maplibre-gl not installed yet; skipping worker copy");
  process.exit(0);
}
mkdirSync("public", { recursive: true });
copyFileSync(src, "public/maplibre-gl-worker.mjs");
console.log("Copied MapLibre worker to public/");
