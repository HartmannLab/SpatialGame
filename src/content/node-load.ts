// Node-only helpers to read and validate content files (used by vite.config.ts and tests).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, sep } from "node:path";
import { parse } from "yaml";
import type { z } from "zod";
import { Credits, Round, ScaleLadder, Translations, type CreditsT, type RoundT, type ScaleLadderT, type TranslationsT } from "./schema.ts";

export class ContentError extends Error {}

function formatIssues(file: string, error: z.ZodError): string {
  const lines = error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`);
  return `Invalid content in ${file}:\n${lines.join("\n")}`;
}

/** Validate one parsed YAML document according to where the file lives. */
export function validateContent(file: string, data: unknown): RoundT | ScaleLadderT | CreditsT | TranslationsT {
  const norm = file.split(sep).join("/");
  if (norm.includes("/content/rounds/")) {
    const res = Round.safeParse(data);
    if (!res.success) throw new ContentError(formatIssues(file, res.error));
    const expectedId = basename(file).replace(/\.ya?ml$/, "");
    if (res.data.id !== expectedId) throw new ContentError(`${file}: id '${res.data.id}' must match file name '${expectedId}'`);
    const folder = basename(dirname(file));
    if (res.data.mode !== folder) throw new ContentError(`${file}: mode '${res.data.mode}' must match folder '${folder}'`);
    return res.data;
  }
  if (norm.endsWith("/content/scale-ladder.yaml")) {
    const res = ScaleLadder.safeParse(data);
    if (!res.success) throw new ContentError(formatIssues(file, res.error));
    return res.data;
  }
  if (norm.endsWith("/content/credits.yaml")) {
    const res = Credits.safeParse(data);
    if (!res.success) throw new ContentError(formatIssues(file, res.error));
    return res.data;
  }
  if (norm.endsWith("/content/translations.yaml")) {
    const res = Translations.safeParse(data);
    if (!res.success) throw new ContentError(formatIssues(file, res.error));
    return res.data;
  }
  throw new ContentError(`${file}: unknown content location`);
}

export function readContentFile(file: string): RoundT | ScaleLadderT | CreditsT | TranslationsT {
  return validateContent(file, parse(readFileSync(file, "utf8")));
}

export function listYaml(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listYaml(p));
    else if (/\.ya?ml$/.test(name)) out.push(p);
  }
  return out.sort();
}
