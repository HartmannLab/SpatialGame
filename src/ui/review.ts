// Content review page (#review): every round with its answers, decoys, notes, sources and review status,
// so group members can validate content in the browser without touching git or YAML.
import { allRounds, ladder } from "../content";
import type { RoundT, TargetT } from "../content/schema";
import { TIER_POINTS } from "../game/scoring";
import { lt } from "../i18n";
import { cloneCanvas, renderImage } from "../images";
import { makeCanvas, pathPolygon } from "../images/geometry";
import { revealText } from "./dialogue";
import { clear, h } from "./dom";

function withTargets(src: HTMLCanvasElement, targets: TargetT[]): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffd75e";
  ctx.setLineDash([8, 5]);
  for (const tg of targets) {
    if (tg.shape === "circle") {
      ctx.beginPath();
      ctx.arc(tg.cx * src.width, tg.cy * src.height, tg.r * src.width, 0, Math.PI * 2);
    } else pathPolygon(ctx, tg.points, src.width);
    ctx.stroke();
  }
  return canvas;
}

function body(r: RoundT): HTMLElement {
  if (r.type === "pick") {
    return h(
      "ul",
      { class: "review-list" },
      ...r.candidates.map((c) => {
        const li = h(
          "li",
          { class: c.valid ? "ok" : "no" },
          h("strong", {}, `${c.valid ? "✓" : "✗"} ${c.label ? lt(c.label) : c.id}`),
          c.valid ? ` · tier ${c.tier} (${TIER_POINTS[c.tier!]} pts)` : " · decoy",
          c.note ? h("div", { class: "muted" }, lt(c.note)) : null,
        );
        if (c.image) {
          const holder = h("div", { class: "review-thumb" });
          li.prepend(holder);
          void renderImage(c.image, 300).then((g) => holder.append(cloneCanvas(g.canvas)));
        }
        return li;
      }),
    );
  }
  if (r.type === "name") {
    return h(
      "div",
      {},
      h("p", { class: "muted" }, `Timer: ${r.time_limit_s} s · ${r.answers.length} accepted answers`),
      h(
        "ul",
        { class: "review-list" },
        ...r.answers.map((a) =>
          h(
            "li",
            { class: "ok" },
            h("strong", {}, a.canonical),
            ` · tier ${a.tier}`,
            a.aliases.length ? h("span", { class: "muted" }, ` · also: ${a.aliases.join(", ")}`) : null,
            a.note ? h("div", { class: "muted" }, lt(a.note)) : null,
          ),
        ),
        ...r.wrong.map((w) => h("li", { class: "no" }, h("strong", {}, `✗ ${w.text}`), h("div", { class: "muted" }, lt(w.note)))),
      ),
    );
  }
  const holder = h("div", { class: "review-spot" });
  void renderImage(r.image, 600, r.targets ?? []).then((g) => holder.append(withTargets(g.canvas, r.targets?.length ? r.targets : g.targets)));
  return h("div", {}, h("p", { class: "muted" }, `${r.taps} tap(s); targets outlined in yellow`), holder);
}

export function showReview(): void {
  const root = document.getElementById("app")!;
  clear(root);
  root.append(
    h("header", { class: "title" }, h("h1", {}, "Content review"), h("a", { href: "#" }, "← back to the game")),
    h("p", { class: "muted" }, `${allRounds.length} rounds. Check facts, decoys, tiers and wording; send corrections to the maintainer with the round id.`),
  );
  for (const r of allRounds) {
    root.append(
      h(
        "section",
        { class: "card review", id: r.id },
        h("p", { class: "muted" }, `${r.id} · ${r.mode} · ${r.type} · `, h("span", { class: r.status === "draft" ? "badge" : "badge ok" }, r.status)),
        h("h2", {}, lt(r.prompt)),
        body(r),
        h("p", {}, h("strong", {}, "Reveal: "), revealText(r.reveal)),
        h("p", {}, h("strong", {}, "Sources: "), ...r.sources.map((s, i) => [i ? "; " : "", s.url ? h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.label) : s.label]).flat()),
        h(
          "p",
          { class: "muted" },
          `Drafted by ${r.review.drafted_by}; reviewed by ${r.review.reviewed_by.join(", ") || "nobody yet"}`,
          r.review.notes ? h("div", { class: "review-notes" }, `Notes: ${r.review.notes}`) : null,
        ),
      ),
    );
  }
  root.append(
    h(
      "section",
      { class: "card review" },
      h("h2", {}, "Scale ladder"),
      h("ul", { class: "review-list" }, ...ladder.levels.map((l) => h("li", {}, h("strong", {}, `${lt(l.name)} · ${l.size_label}`), h("div", { class: "muted" }, lt(l.fact))))),
    ),
  );
}
