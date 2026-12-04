// Browser-side content access. YAML is validated and converted to JSON at build time (vite.config.ts).
import type { RoundT, ScaleLadderT } from "./schema";
import ladderData from "../../content/scale-ladder.yaml";

const modules = import.meta.glob<RoundT | null>("/content/rounds/**/*.yaml", { eager: true, import: "default" });

/** Release builds ship reviewed rounds only (drafts compile to null); dev and playtest builds include drafts, shown with a badge. */
export const INCLUDE_DRAFTS = import.meta.env.MODE !== "release";

export const allRounds: RoundT[] = Object.values(modules)
  .filter((r): r is RoundT => r !== null && (INCLUDE_DRAFTS || r.status === "reviewed"))
  .sort((a, b) => a.id.localeCompare(b.id));

export const ladder: ScaleLadderT = ladderData as ScaleLadderT;

export function roundsFor(mode: RoundT["mode"]): RoundT[] {
  return allRounds.filter((r) => r.mode === mode);
}
