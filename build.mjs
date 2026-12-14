import { build } from "vite";
import {
  readFileSync,
  writeFileSync,
  renameSync,
  cpSync,
  readdirSync,
} from "node:fs";
await build({
  base: "./",
  build: { target: "esnext", rollupOptions: { input: "studio.html" } },
});
renameSync("dist/studio.html", "dist/index.html");
const assets = readdirSync("dist/assets").map((file) => "./assets/" + file);
writeFileSync(
  "dist/sw.js",
  readFileSync("public/sw.js", "utf8").replace(
    "await c.addAll([",
    "await c.addAll([..." + JSON.stringify(assets) + ",",
  ),
);
if (process.argv.includes("--publish"))
  for (let file of readdirSync("dist"))
    cpSync("dist/" + file, file, { recursive: true });
