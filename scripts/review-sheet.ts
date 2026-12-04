// Writes review/review-sheet.csv: one row per round, ready to import into Google Sheets
// (File > Import > Upload). Reviewers fill in status, corrections or reasons, and their name.
// Run: npm run review-sheet
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { listYaml, readContentFile } from "../src/content/node-load.ts";
import type { RoundT } from "../src/content/schema.ts";

const root = join(import.meta.dirname, "..");
const rounds = listYaml(join(root, "content", "rounds")).map((f) => readContentFile(f) as RoundT);
const csv = (v: string) => `"${v.replaceAll('"', '""')}"`;
const header = ["round_id", "mode", "type", "prompt", "status (approved / corrected / rejected)", "what to change (if corrected)", "why (if rejected: not fun, too hard, wrong...)", "reviewer", "comments"];
const rows = rounds.map((r) => [r.id, r.mode, r.type, r.prompt.en, "", "", "", "", ""]);
mkdirSync(join(root, "review"), { recursive: true });
const out = join(root, "review", "review-sheet.csv");
writeFileSync(out, [header, ...rows].map((row) => row.map(csv).join(",")).join("\n") + "\n");
console.log(`Wrote ${rows.length} rounds to ${out}`);
