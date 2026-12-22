// Content schema: the single source of truth for what a round file may contain.
// Used at build time (vite.config.ts) and in tests; the app imports only the types.
import { z } from "zod";

/** Languages the game is translated into, besides English (the source language). */
export const TRANSLATED = ["fr", "de"] as const;
export const Lang = z.enum(["en", ...TRANSLATED]);
export const TranslatedLang = z.enum(TRANSLATED);

/** Player-facing text, keyed by language. English is required; other languages are optional. */
export const Text = z.object({ en: z.string().min(1) }).catchall(z.string());

/**
 * Review status of one translation. Translations are reviewed like rounds: release builds drop every
 * translation not marked `reviewed` (the English text is shown instead).
 */
export const TranslationStatus = z
  .object({
    status: z.enum(["draft", "reviewed"]),
    translated_by: z.string().min(1),
    reviewed_by: z.array(z.string()).default([]),
    reviewed_on: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine((t) => t.status !== "reviewed" || t.reviewed_by.length > 0, "status 'reviewed' requires reviewed_by");

/** content/translations.yaml: the interface strings (src/i18n/<lang>.json), scale ladder, intro and credits. */
export const Translations = z.record(TranslatedLang, TranslationStatus);

/**
 * Accepted answers in other languages: the first entry is shown to players of that language; all entries,
 * in every language, are accepted from any player.
 */
const LocalNames = z.partialRecord(TranslatedLang, z.array(z.string().min(1)).min(1)).optional();

export const Source = z.object({
  kind: z.enum(["literature", "database", "inhouse", "synthetic", "textbook", "website"]),
  label: z.string().min(1),
  url: z.url().optional(),
  note: z.string().optional(),
});

/** An image drawn in code by a generator in src/images/ (synthetic, exact ground truth). */
export const GeneratedImage = z.object({
  generator: z.string().min(1),
  seed: z.number().int().default(1),
  params: z.record(z.string(), z.unknown()).default({}),
});

/** An image file in content/images/. Provenance is mandatory (see docs/image-sources.md). */
export const FileImage = z.object({
  src: z.string().min(1),
  alt: Text,
  /** Attribution text exactly as the source asks for it. */
  credit: z.string().min(1),
  /**
   * SPDX-style licence id, e.g. "CC-BY-4.0". NonCommercial images are allowed in the outreach edition
   * but are tracked (see isCommercialOk and `npm run licences`) so a commercial edition can drop them.
   */
  license: z.string().min(1),
  /** Where the original came from. */
  source_url: z.url(),
  /** True if cropped, recoloured or otherwise adapted (target outlines drawn by the game don't count). */
  modified: z.boolean().default(false),
});

export const ImageRef = z.union([GeneratedImage, FileImage]);

/** Target regions use normalised image coordinates (0..1, origin top-left). */
export const Target = z.discriminatedUnion("shape", [
  z.object({
    shape: z.literal("circle"),
    cx: z.number().min(0).max(1),
    cy: z.number().min(0).max(1),
    r: z.number().positive().max(1),
    label: Text.optional(),
  }),
  z.object({
    shape: z.literal("polygon"),
    points: z.array(z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)])).min(3),
    label: Text.optional(),
  }),
]);

/** The two alien hosts. Education reveals are short dialogues between them. */
export const Speaker = z.enum(["lumma", "noly"]);
export const DialogueLine = z.object({ speaker: Speaker, text: Text });
/** A neutral note (required in expert mode) or a dialogue (education mode). */
export const Reveal = z.union([Text, z.array(DialogueLine).min(1)]);

/** Rarity tier: 1 = obvious, 2 = uncommon, 3 = rare. Rarer valid answers score more. */
export const Tier = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const PickCandidate = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    label: Text.optional(),
    image: ImageRef.optional(),
    valid: z.boolean(),
    tier: Tier.optional(),
    /** Shown in the reveal: why it is valid, or why it is a decoy. */
    note: Text.optional(),
  })
  .refine((c) => c.label || c.image, "a candidate needs a label or an image")
  .refine((c) => !c.valid || c.tier !== undefined, "valid candidates need a tier");

export const NameAnswer = z.object({
  canonical: z.string().min(1),
  aliases: z.array(z.string().min(1)).default([]),
  tier: Tier,
  note: Text.optional(),
  names: LocalNames,
});

/** Common wrong answers that deserve a friendly explanation instead of a bare "no". */
export const WrongAnswer = z.object({
  text: z.string().min(1),
  aliases: z.array(z.string().min(1)).default([]),
  note: Text,
  names: LocalNames,
});

const base = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  mode: z.enum(["education", "expert"]),
  status: z.enum(["draft", "reviewed"]),
  topics: z.array(z.string()).default([]),
  /** The question or task itself, in one or two short sentences. It is all the recap repeats. */
  prompt: Text,
  /** Optional: what the player needs to know first, shown above the question in lighter type. Two short sentences at most. */
  context: Text.optional(),
  /** Optional help the player can open (free of charge): what to look for. */
  hint: Text.optional(),
  /** Optional small line under the prompt, e.g. "(source: Human Protein Atlas)". */
  prompt_note: Text.optional(),
  /** Shown after the round: a dialogue between the hosts (education) or a neutral note (expert). */
  reveal: Reveal,
  sources: z.array(Source).min(1),
  review: z.object({
    drafted_by: z.string().min(1),
    reviewed_by: z.array(z.string()).default([]),
    reviewed_on: z.string().optional(),
    notes: z.string().optional(),
  }),
  /** One entry per language this round is translated into, with its own review status. */
  translations: z.partialRecord(TranslatedLang, TranslationStatus).optional(),
};

export const PickRound = z.object({
  ...base,
  type: z.literal("pick"),
  /** Optional image the question is about, shown above the options. */
  image: ImageRef.optional(),
  /** At most 10 options (round 11): more makes players spend too long on one question. */
  candidates: z.array(PickCandidate).min(3).max(10),
});

export const NameRound = z.object({
  ...base,
  type: z.literal("name"),
  time_limit_s: z.number().int().min(5).max(120).default(25),
  /** false: one answer counts (Krillion-style). true: name as many as you can before time runs out. */
  multi: z.boolean().default(false),
  /**
   * Multi mode only: a full score means scoring non-stop at a reasonable pace, i.e. one answer every
   * `seconds_per_answer` seconds (default 5; raise it for long answers). Not finding every answer.
   */
  seconds_per_answer: z.number().positive().max(30).optional(),
  /**
   * Offer the closest answer when a spelling is slightly off: it is written into the text box, and the player submits
   * again to confirm. For words (diseases, organs, names), never for genes or markers, where neighbours are one letter apart.
   */
  suggest_typos: z.boolean().default(false),
  answers: z.array(NameAnswer).min(1),
  wrong: z.array(WrongAnswer).default([]),
});

export const SpotRound = z.object({
  ...base,
  type: z.literal("spot"),
  image: ImageRef,
  /** How many taps the player gets. */
  taps: z.number().int().min(1).max(10).default(1),
  /** Required for file images; generated images supply their own targets. */
  targets: z.array(Target).optional(),
});

/**
 * Guess the number (round 12): type an estimate; the closer it is, on a log scale, the more points. For well-defined
 * quantities whose size is hard to picture (a zoom factor, a count per area).
 */
export const EstimateRound = z.object({
  ...base,
  type: z.literal("estimate"),
  /** The value the reveal shows. */
  answer: z.number().positive(),
  /** Guesses inside this range score full points (the quantity varies, or sources differ). Defaults to the answer alone. */
  full_range: z.tuple([z.number().positive(), z.number().positive()]).optional(),
  /** Shown after the numbers, e.g. "×" or "hairs". */
  unit: Text.optional(),
  /** How many powers of ten off a guess can be before it scores nothing: with 2, 10× off scores half and 100× off nothing. */
  tolerance: z.number().positive().max(4).default(2),
  /**
   * How many lengths multiply into the quantity: 1 for a length, a time or a ratio of lengths (a zoom factor), 2 for a
   * count per area, 3 for a count per volume. Misjudging a length by 10× puts a per-area guess 100× off, so the
   * tolerance is multiplied by this: errors are judged per length (2026-12-21).
   */
  dimensions: z.number().int().min(1).max(3).default(1),
  /** One or two sentences on where the answer comes from, shown with it. */
  explain: Text,
});

export const Round = z
  .discriminatedUnion("type", [PickRound, NameRound, SpotRound, EstimateRound])
  .superRefine((r, ctx) => {
    if (r.status === "reviewed" && r.review.reviewed_by.length === 0) {
      ctx.addIssue({ code: "custom", message: "status 'reviewed' requires review.reviewed_by" });
    }
    if (r.mode === "expert" && Array.isArray(r.reveal)) {
      ctx.addIssue({ code: "custom", message: "expert rounds use a neutral note as reveal, not a dialogue" });
    }
    if (r.type === "pick") {
      const ids = r.candidates.map((c) => c.id);
      if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "duplicate candidate ids" });
      if (!r.candidates.some((c) => c.valid)) ctx.addIssue({ code: "custom", message: "pick round needs a valid candidate" });
      if (!r.candidates.some((c) => !c.valid)) ctx.addIssue({ code: "custom", message: "pick round needs a decoy" });
    }
    if (r.type === "estimate" && r.full_range && !(r.full_range[0] <= r.answer && r.answer <= r.full_range[1])) {
      ctx.addIssue({ code: "custom", message: "estimate: full_range must contain the answer" });
    }
    if (r.type === "spot" && "src" in r.image && !r.targets?.length) {
      ctx.addIssue({ code: "custom", message: "spot rounds with an image file need targets" });
    }
  });

/** Credits screen. Reviewers listed in round files are added automatically. */
export const Credits = z.object({
  design: z.array(z.string().min(1)).min(1),
  reviewers: z.array(z.string().min(1)).default([]),
  translation: z.array(z.string().min(1)).default([]),
  citizen_testers: z.array(z.string().min(1)).default([]),
  inspired_by: z.array(z.string().min(1)).default([]),
  implemented_with: z.string().min(1),
  /** Copyright line for the code and original content, shown under the licence note. */
  copyright: z.string().min(1).optional(),
});

/** True for licences that also allow commercial use (everything except NonCommercial and "all rights reserved"). */
export function isCommercialOk(license: string): boolean {
  return !/(^|[-\s])NC([-\s]|$)/i.test(license) && !/non-?commercial|all rights reserved/i.test(license);
}

export const ScaleLevel = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: Text,
  size_m: z.number().positive(),
  size_label: z.string().min(1),
  sprite: z.string().optional(),
  fact: Text,
  /**
   * Another landmark for Education, where the expert one means nothing to a newcomer: something everybody can picture,
   * with a well-established size of its own.
   */
  education: z
    .object({ name: Text, size_m: z.number().positive(), size_label: z.string().min(1), sprite: z.string(), fact: Text, sources: z.array(Source).min(1) })
    .optional(),
  sources: z.array(Source).min(1),
});

export const ScaleLadder = z
  .object({ levels: z.array(ScaleLevel).min(5) })
  .refine(
    (l) => [(lv: z.infer<typeof ScaleLevel>) => lv.size_m, (lv: z.infer<typeof ScaleLevel>) => lv.education?.size_m ?? lv.size_m].every((size) => l.levels.every((lv, i) => i === 0 || size(lv) < size(l.levels[i - 1]))),
    "levels must go from largest to smallest, in both modes",
  );

export type LocalText = z.infer<typeof Text>;
export type LangT = z.infer<typeof Lang>;
export type TranslatedLangT = z.infer<typeof TranslatedLang>;
export type TranslationsT = z.infer<typeof Translations>;
export type SourceT = z.infer<typeof Source>;
export type ImageRefT = z.infer<typeof ImageRef>;
export type GeneratedImageT = z.infer<typeof GeneratedImage>;
export type TargetT = z.infer<typeof Target>;
export type TierT = z.infer<typeof Tier>;
export type SpeakerT = z.infer<typeof Speaker>;
export type DialogueLineT = z.infer<typeof DialogueLine>;
export type RevealT = z.infer<typeof Reveal>;
export type PickCandidateT = z.infer<typeof PickCandidate>;
export type PickRoundT = z.infer<typeof PickRound>;
export type NameRoundT = z.infer<typeof NameRound>;
export type SpotRoundT = z.infer<typeof SpotRound>;
export type EstimateRoundT = z.infer<typeof EstimateRound>;
export type RoundT = z.infer<typeof Round>;
export type ScaleLevelT = z.infer<typeof ScaleLevel>;
export type ScaleLadderT = z.infer<typeof ScaleLadder>;
export type CreditsT = z.infer<typeof Credits>;
