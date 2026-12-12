import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { sharedVocabularyPlugin } from "./server/vocabulary.ts";

function precacheBuild(): Plugin {
  let outputDir: string;
  return {
    name: "lexifill-precache",
    apply: "build",
    configResolved(config) {
      outputDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const entries = await readdir(outputDir, { recursive: true, withFileTypes: true });
      const files = entries.filter(entry => entry.isFile())
        .map(entry => relative(outputDir, join(entry.parentPath, entry.name)).split(sep).join("/"))
        // GitHub Pages artifacts omit hidden files by default.
        .filter(file => file.split("/").every(part => !part.startsWith(".")))
        .sort();
      const hash = createHash("sha256");
      for (const file of files) {
        const contents = await readFile(join(outputDir, file));
        hash.update(file).update("\0").update(createHash("sha256").update(contents).digest());
      }
      const worker = join(outputDir, "sw.js");
      const precache = { version: hash.digest("hex").slice(0, 16), files: files.filter(file => file !== "sw.js") };
      const source = await readFile(worker, "utf8");
      await writeFile(worker, `const precache = ${JSON.stringify(precache)};\n${source}`);
    },
  };
}

export default defineConfig({
  base: "./",
  server: {
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/vocabulary.json", "**/.vocabulary-*.tmp"] },
  },
  plugins: [sharedVocabularyPlugin(), precacheBuild()],
});
