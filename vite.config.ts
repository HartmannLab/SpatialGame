import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readContentFile, validateContent } from "./src/content/node-load.ts";
import { TRANSLATED, type TranslationsT } from "./src/content/schema.ts";
import { stripLanguages, unreviewedLanguages } from "./src/content/strip.ts";

/**
 * Turns content YAML into validated JSON modules; invalid content fails the build with a readable message.
 * In release mode, draft rounds compile to null and unreviewed translations are dropped, so unreviewed content
 * never ships in the file.
 */
function contentYaml(): Plugin {
  let release = false;
  return {
    name: "labgame-content-yaml",
    configResolved(config) {
      release = config.mode === "release";
    },
    transform(code, id) {
      if (!/\.ya?ml$/.test(id)) return null;
      let data = validateContent(id, parse(code));
      if (release) {
        if ("status" in data && data.status !== "reviewed") return { code: "export default null;", map: null };
        // Rounds carry their own translation status; the ladder and credits follow content/translations.yaml.
        const status = "id" in data ? data.translations : (readContentFile(new URL("./content/translations.yaml", import.meta.url).pathname) as TranslationsT);
        data = stripLanguages(data, unreviewedLanguages(status, TRANSLATED));
      }
      return { code: `export default ${JSON.stringify(data)};`, map: null };
    },
  };
}

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  // Relative asset paths, so the build works from any folder or straight from disk.
  base: "./",
  plugins: [contentYaml(), viteSingleFile()],
  build: { outDir: "dist", assetsInlineLimit: 100_000_000 },
  test: { include: ["tests/**/*.test.ts"] },
});
