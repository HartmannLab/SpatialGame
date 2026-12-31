// Project overview figure (dev only: open /overview.html with `npm run dev`; not part of the game build).
// One 16:9 picture of what the project is, why it exists and how it is made, for the README and slides.
// To update docs/img/overview.png: open /overview.html at 1600×900 and save a 2× screenshot (3200×1800).
// Edit the texts below; the sprites come from the game itself.
import nunitoUrl from "../fonts/nunito-latin-wght-normal.woff2";
import pixelifyUrl from "../fonts/pixelify-sans-latin-wght-normal.woff2";
import { PALETTE, sprite } from "../art/sprites";
import { DESIGNS, renderGrid, upscale } from "./icons";
import { allRounds } from "../content";

const W = 1600;
const H = 900;

// Small extra icons for the figure only, as text maps in the game's palette.
const P: Record<string, string> = { ...PALETTE, c: "#fff8ef", m: "#8fe3b0", q: "#2f9e63" };
const MAPS: Record<string, string[]> = {
  // Claude at work: a terminal with a prompt.
  terminal: [
    "kkkkkkkkkkkkkkkkkk",
    "kssssssssssssssssk",
    "kspsysmssssssssssk",
    "kkkkkkkkkkkkkkkkkk",
    "kKKKKKKKKKKKKKKKKk",
    "kKmKKKKKKKKKKKKKKk",
    "kKKmKKKKKKKKKKKKKk",
    "kKKKmKKKKKKKKKKKKk",
    "kKKmKKKKKKKKKKKKKk",
    "kKmKKKmmmmmKKKKKKk",
    "kKKKKKKKKKKKKKKKKk",
    "kkkkkkkkkkkkkkkkkk",
  ],
  // A round file: a page with lines.
  page: [
    "kkkkkkkkkk",
    "kcccccccck",
    "kcSSSSSSck",
    "kcccccccck",
    "kcSSSSSSck",
    "kcccccccck",
    "kcSSSSccck",
    "kcccccccck",
    "kcSSSSSSck",
    "kcccccccck",
    "kkkkkkkkkk",
  ],
  bulb: [
    "...kkkkk...",
    "..kccccck..",
    ".kccwcccck.",
    ".kcwccccck.",
    ".kccccccck.",
    ".kccccccck.",
    "..kcccyck..",
    "...kcyck...",
    "...kSSSk...",
    "...kSSSk...",
    "....kkk....",
  ],
  phone: [
    ".kkkkkkkkk.",
    "kSSSSSSSSSk",
    "kSKKKKKKKSk",
    "kSKbbbbbKSk",
    "kSKbbybbKSk",
    "kSKbbbbbKSk",
    "kSKmmmmmKSk",
    "kSKbbbbbKSk",
    "kSKllllKKSk",
    "kSKKKKKKKSk",
    "kSSSSkSSSSk",
    ".kkkkkkkkk.",
  ],
  check: [
    "..kkkkk..",
    ".kqqqqqk.",
    "kqqqqqqwk",
    "kqqqqqwqk",
    "kqwqqwqqk",
    "kqqwwqqqk",
    ".kqqwqqk.",
    "..kkkkk..",
  ],
  arrow: [
    "....k....",
    "....kk...",
    "kkkkkyk..",
    "kyyyyyyk.",
    "kyyyyyyyk",
    "kyyyyyyk.",
    "kkkkkyk..",
    "....kk...",
    "....k....",
  ],
};

function mapCanvas(id: string): HTMLCanvasElement {
  const rows = MAPS[id];
  if (rows.some((r) => r.length !== rows[0].length)) throw new Error(`Uneven rows in ${id}`);
  const cv = document.createElement("canvas");
  cv.width = rows[0].length;
  cv.height = rows.length;
  const c = cv.getContext("2d")!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      c.fillStyle = P[ch] ?? "#ff00ff";
      c.fillRect(x, y, 1, 1);
    }),
  );
  return cv;
}

/** A sprite or figure icon, scaled up with hard pixels. */
function pix(id: string, scale: number): HTMLCanvasElement {
  if (!MAPS[id]) return sprite(id, scale, "px");
  const cv = mapCanvas(id);
  cv.className = "px";
  cv.style.width = `${cv.width * scale}px`;
  cv.style.height = `${cv.height * scale}px`;
  return cv;
}

const CSS = `
@font-face { font-family: "Nunito"; font-weight: 200 1000; src: url("${nunitoUrl}") format("woff2-variations"); }
@font-face { font-family: "Pixelify Sans"; font-weight: 400 700; src: url("${pixelifyUrl}") format("woff2-variations");
  unicode-range: U+0000-002F, U+003A-00FF, U+2000-206F; }
:root { --ink: #2b2140; --cream: #fff8ef; --cream-2: #f6ead9; --mint: #8fe3b0; --mint-dark: #2f9e63; --pink: #ff9fb5;
  --yellow: #ffd75e; --lavender: #c9b6ff; --sky: #9fd8f7; --muted: #6d6585; --peach: #ffb06b; }
* { box-sizing: border-box; }
html, body { margin: 0; background: #1b1738; }
.frame { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; color: var(--ink);
  font-family: "Nunito", system-ui, sans-serif; font-size: 18px; line-height: 1.3;
  background: linear-gradient(#241f4a 0 14%, #29234f 14% 28%, #2e2756 28% 42%, #342c5e 42% 56%, #3a3168 56% 70%, #413672 70% 84%, #4a3d82 84%); }
.px { image-rendering: pixelated; display: block; flex: none; }
.star { position: absolute; background: #fff; }
.display { font-family: "Pixelify Sans", "Nunito", sans-serif; }

/* Header */
.header { position: absolute; left: 40px; right: 40px; top: 26px; display: flex; align-items: center; gap: 22px; }
.logo { width: 92px; height: 92px; border-radius: 22px; border: 3px solid var(--ink); box-shadow: 0 0 0 3px var(--lavender); overflow: hidden; flex: none; }
.logo canvas { width: 100%; height: 100%; }
.title h1 { margin: 0; font-size: 56px; line-height: 1; color: var(--cream); font-weight: 700; text-shadow: 0 4px 0 var(--ink); letter-spacing: 1px; }
.title h1 small { font-family: "Nunito"; font-size: 16px; font-weight: 700; color: var(--lavender); border: 2px solid var(--lavender);
  border-radius: 999px; padding: 2px 10px; vertical-align: middle; margin-left: 10px; letter-spacing: 0; text-shadow: none; position: relative; top: -6px; }
.title p { margin: 8px 0 0; font-size: 22px; color: #e9e3ff; font-weight: 600; }
.stats { margin-left: auto; display: grid; grid-template-columns: auto auto; gap: 8px; }
.stat { background: rgba(255, 248, 239, 0.08); border: 2px solid var(--lavender); color: var(--cream); border-radius: 12px;
  padding: 5px 12px; font-size: 16px; font-weight: 700; white-space: nowrap; }
.stat b { color: var(--yellow); font-weight: 900; }

/* Why */
.why { position: absolute; left: 40px; right: 40px; top: 142px; height: 112px; display: flex; align-items: flex-end; gap: 18px; }
.bubble { position: relative; flex: 1; background: var(--cream); border: 3px solid var(--ink); border-radius: 14px; box-shadow: 0 4px 0 var(--ink);
  padding: 12px 20px; font-size: 19.5px; line-height: 1.38; align-self: center; }
.bubble .tag { font-family: "Pixelify Sans"; font-weight: 700; font-size: 24px; color: var(--mint-dark); margin-right: 8px; }
.bubble::before, .bubble::after { content: ""; position: absolute; bottom: 18px; border: 11px solid transparent; }
.bubble::before { left: -22px; border-right-color: var(--ink); }
.bubble::after { right: -22px; border-left-color: var(--ink); }

/* Flow cards */
.flow { position: absolute; left: 40px; top: 284px; display: grid; grid-template-columns: repeat(4, 350px); column-gap: 40px; }
.card { position: relative; height: 432px; background: var(--cream); border: 3px solid var(--ink); border-radius: 16px; box-shadow: 0 5px 0 var(--ink);
  display: flex; flex-direction: column; overflow: hidden; }
.card-head { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-bottom: 3px solid var(--ink); min-height: 74px; }
.num { width: 36px; height: 36px; border-radius: 50%; background: var(--ink); color: var(--cream); font-weight: 900; font-size: 21px;
  display: grid; place-items: center; flex: none; }
.card-head h2 { margin: 0; font-size: 29px; line-height: 1; font-weight: 900; letter-spacing: 0.2px; }
.card-head .sub { font-size: 16.5px; font-weight: 800; color: var(--ink); opacity: 0.75; margin-top: 4px; }
.card-head .icon { margin-left: auto; }
.card-body { padding: 12px 16px 0; flex: 1; display: flex; flex-direction: column; gap: 9px; }
.who { display: flex; align-items: center; gap: 10px; }
.who b { font-size: 19px; display: block; line-height: 1.15; }
.who span { font-size: 15.5px; color: var(--muted); font-weight: 700; }
ul { margin: 0; padding-left: 20px; }
li { margin: 2px 0; }
li::marker { color: var(--muted); }
.rows { display: flex; flex-direction: column; gap: 8px; }
.row { display: flex; align-items: center; gap: 10px; }
.row .ic { width: 46px; display: flex; justify-content: center; gap: 2px; flex: none; }
.row b { font-weight: 800; }
.out { margin-top: auto; border-top: 3px dashed rgba(43, 33, 64, 0.25); padding: 9px 16px 11px; font-size: 16px; font-weight: 700; color: var(--muted); }
.out b { color: var(--ink); }
.ladder { display: flex; align-items: flex-end; justify-content: space-between; padding: 2px 0 0; }
.ladder-ends { display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 800; color: var(--muted); margin-top: -2px; }
.gate { display: flex; gap: 10px; align-items: center; background: #fff1b8; border: 2px solid var(--ink); border-radius: 10px; padding: 7px 10px; font-size: 16.5px; line-height: 1.28; }
.mode { border: 2px solid var(--ink); border-radius: 12px; padding: 8px 12px 9px; display: flex; gap: 10px; align-items: flex-start; }
.mode h3 { margin: 0 0 3px; font-size: 19px; line-height: 1.15; }
.mode h3 em { display: block; font-style: normal; color: var(--muted); font-weight: 800; font-size: 16.5px; }
.mode p { margin: 0; font-size: 16px; line-height: 1.3; }
.mode.edu { background: #e3f8ea; }
.mode.exp { background: #ece6ff; }
.arrow { position: absolute; top: ${284 + 216 - 18}px; }

/* Feedback loop */
.loop { position: absolute; inset: 0; pointer-events: none; }
.actor { position: absolute; top: 744px; width: 390px; height: 92px; background: var(--cream); border: 3px solid var(--ink); border-radius: 14px;
  box-shadow: 0 4px 0 var(--ink); display: flex; align-items: center; gap: 12px; padding: 8px 14px; }
.actor b { font-size: 20px; display: block; line-height: 1.1; margin-bottom: 2px; }
.actor p { margin: 0; font-size: 16.5px; line-height: 1.28; }
.loop-label { position: absolute; top: 800px; left: 236px; font-family: "Pixelify Sans"; font-weight: 700; font-size: 26px; color: var(--yellow);
  text-shadow: 0 3px 0 var(--ink); }
.loop-label small { display: block; font-family: "Nunito"; font-size: 15.5px; font-weight: 700; color: #e9e3ff; text-shadow: none; margin-top: 2px; }
.footer { position: absolute; left: 40px; right: 40px; bottom: 14px; text-align: center; font-size: 15px; font-weight: 700; color: #cfc6ee; }
`;

const card = (n: number, color: string, title: string, sub: string, icon: string, body: string, out: string) => `
  <section class="card">
    <div class="card-head" style="background:${color}">
      <div class="num">${n}</div>
      <div><h2>${title}</h2><div class="sub">${sub}</div></div>
      <div class="icon">${icon}</div>
    </div>
    <div class="card-body">${body}</div>
    <div class="out">${out}</div>
  </section>`;

/** Placeholder for a pixel sprite, filled in after the HTML is parsed. */
const s = (id: string, scale: number) => `<i data-px="${id}" data-scale="${scale}"></i>`;

const LADDER = ["earth", "city", "human", "kidney", "glomerulus", "cell", "mitochondrion", "dna"];

const html = `
<div class="frame">
  <div class="header">
    <div class="logo" id="logo"></div>
    <div class="title">
      <h1 class="display">Spatial Visitors<small>working title</small></h1>
      <p>A cute phone game about spatial omics, made by a research lab together with Claude</p>
    </div>
    <div class="stats">
      <div class="stat"><b>${allRounds.length}</b> rounds, <b>${new Set(allRounds.map((r) => r.type)).size}</b> round types</div>
      <div class="stat">English · Français · Deutsch</div>
      <div class="stat">Works offline, no personal data</div>
      <div class="stat">v0.1 → v0.11 in <b>3</b> weeks</div>
    </div>
  </div>

  <div class="why">
    ${s("lumma", 4)}
    <div class="bubble"><span class="tag display">Why?</span>Spatial omics reads molecules right where they sit in a tissue. It is powerful, young and hard to explain.
      A two-minute daily game can show anyone why location matters, and give researchers a playful way to test and share what the field knows.</div>
    ${s("noly", 4)}
  </div>

  <div class="flow">
    ${card(1, "var(--yellow)", "Ideas", "People set the direction", s("bulb", 4), `
      <div class="who">${s("scientist", 2)}<div><b>Project lead</b><span>spatial omics researcher</span></div></div>
      <ul>
        <li>Vision and game design</li>
        <li>Answers Claude's planning questions</li>
        <li>Makes every call; each decision is logged</li>
      </ul>
      <div class="who">${s("flask", 3)}<div><b>Lab members</b><span>suggest topics and questions</span></div></div>`,
      `→ to Claude: <b>design prompts, question ideas, feedback</b>`)}
    ${card(2, "var(--mint)", "Claude", "Managing agent", s("terminal", 3), `
      <div>Plans the work, codes the game engine and leads a team of sub&#8209;agents:</div>
      <div class="rows">
        <div class="row"><div class="ic">${s("page", 3)}</div><div><b>Round writers</b> draft rounds, each with sources</div></div>
        <div class="row"><div class="ic">${s("microscope", 2)}</div><div><b>Fact-checker</b> challenges every claim</div></div>
        <div class="row"><div class="ic">${s("flag-fr", 1.5)}${s("flag-de", 1.5)}</div><div><b>Translators</b> into French and German</div></div>
        <div class="row"><div class="ic">${s("dna", 2)}</div><div><b>Data tools</b> build rounds from open databases</div></div>
      </div>`,
      `→ <b>drafts</b>: rounds, translations, code`)}
    ${card(3, "var(--sky)", "The game", "Content + engine", s("ufo", 3), `
      <ul>
        <li><b>Pick until you bust</b>, <b>Name as many</b>, <b>Spot the region</b>, <b>Guess the number</b></li>
        <li>Rarer valid answers score more; your score zooms in from Earth to DNA:</li>
      </ul>
      <div>
        <div class="ladder">${LADDER.map((id) => s(id, 1.5)).join("")}</div>
      </div>
      <div class="gate">${s("check", 3)}<div><b>Review gate:</b> every round is sourced, and only rounds a lab expert marks “reviewed” are released</div></div>`,
      `→ <b>an offline HTML file</b> + <b>Android app</b>`)}
    ${card(4, "var(--pink)", "Players", "Two modes, two goals", s("human", 2), `
      <div class="mode edu">${s("lumma", 2)}<div><h3>Education <em>→ outreach</em></h3>
        <p>For anyone curious, from school biology up: Lumma and Noly explain each answer.</p></div></div>
      <div class="mode exp">${s("microscope", 2)}<div><h3>Expert <em>→ exchange in the field</em></h3>
        <p>For spatial omics researchers: daily challenges spark friendly rivalry between labs.</p></div></div>`,
      `→ <b>scores, questions and feedback</b>`)}
  </div>

  ${[0, 1, 2].map((i) => `<div class="arrow" style="left:${40 + 350 + i * 390 + 2}px">${s("arrow", 4)}</div>`).join("")}

  <svg class="loop" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <path d="M 1385 724 V 790 H 215 V 740" fill="none" stroke="#2b2140" stroke-width="12" stroke-linejoin="round" />
    <path d="M 1385 724 V 790 H 215 V 740" fill="none" stroke="#ffd75e" stroke-width="6" stroke-dasharray="16 10" stroke-linejoin="round" />
    <path d="M 215 722 L 199 746 L 231 746 Z" fill="#ffd75e" stroke="#2b2140" stroke-width="4" stroke-linejoin="round" />
  </svg>
  <div class="loop-label">Feedback loop<small>every version goes back to people</small></div>
  <div class="actor" style="left:520px">${s("scientist", 2)}${s("check", 3)}<div><b>Expert reviewers</b>
    <p>Fact-check rounds and translations, then mark them “reviewed”</p></div></div>
  <div class="actor" style="left:940px">${s("phone", 4)}<div><b>Citizen testers</b>
    <p>Play test builds on their phones and tell us what confuses or delights them</p></div></div>

  <div class="footer">Static web game and Android app · collects no personal data · open source (AGPL-3.0) · a Hartmann Lab side project</div>
</div>`;

function stars(frame: HTMLElement): void {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const st = document.createElement("div");
    st.className = "star";
    const size = rnd() < 0.2 ? 4 : 2;
    Object.assign(st.style, {
      left: `${Math.floor(rnd() * W)}px`,
      top: `${Math.floor(rnd() * H)}px`,
      width: `${size}px`,
      height: `${size}px`,
      opacity: String(0.35 + rnd() * 0.6),
      background: rnd() < 0.25 ? "#ffe9a8" : "#ffffff",
    });
    frame.prepend(st);
  }
}

async function render(): Promise<void> {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  document.body.innerHTML = html;
  for (const el of document.querySelectorAll<HTMLElement>("[data-px]")) el.replaceWith(pix(el.dataset.px!, Number(el.dataset.scale)));
  const icon = DESIGNS.find((d) => d.id === "ufo-scientist")!;
  const logo = upscale(renderGrid(icon), 192, true);
  logo.className = "px";
  document.getElementById("logo")!.append(logo);
  stars(document.querySelector(".frame")!);
  await document.fonts.ready;
  document.body.dataset.ready = "1";
}

void render();
