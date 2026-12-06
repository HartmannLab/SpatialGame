// Pick-grid layout, shared by the round UI and the content tests (DOM-free).
import type { PickCandidateT } from "../content/schema";

/** Above this many characters, a label no longer fits half a phone screen comfortably. */
export const LONG_LABEL = 34;

/**
 * Text rounds with a long label get one full-width button per row. The longest label in *any* language decides,
 * so a round keeps the same layout (and an even 2-column grid) whatever language is played.
 */
export function singleColumn(candidates: readonly PickCandidateT[]): boolean {
  if (candidates.some((c) => c.image)) return false;
  return candidates.some((c) => c.label && Object.values(c.label).some((s) => s.length > LONG_LABEL));
}
