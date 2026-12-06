// Writes review/review-sheet.csv: one row per round, ready to import into Google Sheets
// (File > Import > Upload). Reviewers fill in status, corrections or reasons, and their name.
// Translations are reviewed in the same sheet: one block of columns per language (check the full text on the
// #review page, switched to that language, which shows each translation above the English original).
// Run: npm run review-sheet
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { listYaml, readContentFile } from "../src/content/node-load.ts";
import { TRANSLATED, type RoundT } from "../src/content/schema.ts";

const root = join(import.meta.dirname, "..");
const rounds = listYaml(join(root, "content", "rounds")).map((f) => readContentFile(f) as RoundT);
const csv = (v: string) => `"${v.replaceAll('"', '""')}"`;
const langs = TRANSLATED;
const header = [
  "round_id",
  "mode",
  "type",
  "prompt",
  "status (approved / corrected / rejected)",
  "what to change (if corrected)",
  "why (if rejected: not fun, too hard, wrong...)",
  "reviewer",
  "comments",
  ...langs.flatMap((l) => [`${l}: prompt`, `${l}: translation status`, `${l}: approved / corrected`, `${l}: what to change`, `${l}: reviewer`]),
];
const rows = rounds.map((r) => [
  r.id,
  r.mode,
  r.type,
  r.prompt.en,
  "",
  "",
  "",
  "",
  "",
  ...langs.flatMap((l) => [r.prompt[l] ?? "", r.translations?.[l]?.status ?? "not translated", "", "", ""]),
]);
mkdirSync(join(root, "review"), { recursive: true });
const out = join(root, "review", "review-sheet.csv");
writeFileSync(out, [header, ...rows].map((row) => row.map(csv).join(",")).join("\n") + "\n");
console.log(`Wrote ${rows.length} rounds to ${out}`);
