import { defineConfig } from "vite";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

// Le dépôt est « à plat » (tous les fichiers à la racine, sans dossier public/).
// Ces fichiers doivent exister tels quels à la racine de dist/ :
// - sw.js est enregistré par main.js via "/sw.js"
// - manifest.webmanifest et le logo sont référencés en chemin absolu par le manifest et le service worker
const STATIC_FILES = ["sw.js", "manifest.webmanifest", "1795970383715.jpg"];

function copyRootStaticFiles() {
  let outDir = resolve(root, "dist");
  return {
    name: "copy-root-static-files",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      for (const name of STATIC_FILES) {
        const from = resolve(root, name);
        if (!existsSync(from)) {
          throw new Error(`Fichier statique manquant à la racine du dépôt : ${name}`);
        }
        copyFileSync(from, resolve(outDir, name));
      }
    }
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [copyRootStaticFiles()]
});
