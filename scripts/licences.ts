// Lists every bundled image file with its licence, and flags the ones a commercial edition would have
// to drop (NonCommercial or all-rights-reserved). Run: npm run licences
import { join } from "node:path";
import { listYaml, readContentFile } from "../src/content/node-load.ts";
import { isCommercialOk, type ImageRefT, type RoundT } from "../src/content/schema.ts";

const root = join(import.meta.dirname, "..");
const rounds = listYaml(join(root, "content", "rounds")).map((f) => readContentFile(f) as RoundT);
const images = (r: RoundT): ImageRefT[] =>
  r.type === "spot" ? [r.image] : r.type === "pick" ? r.candidates.flatMap((c) => (c.image ? [c.image] : [])) : [];
let files = 0;
let blocked = 0;
for (const r of rounds) {
  for (const img of images(r)) {
    if (!("src" in img)) continue;
    files++;
    const ok = isCommercialOk(img.license);
    if (!ok) blocked++;
    console.log(`${ok ? "  " : "NC"}  ${r.id.padEnd(26)} ${img.license.padEnd(14)} ${img.src}  (${img.credit})`);
  }
}
console.log(`\n${files} image file(s); ${blocked} not usable in a commercial edition.`);
